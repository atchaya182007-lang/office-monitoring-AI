
import cv2
import requests
import time
import os
import sys
import base64
import numpy as np
import threading
from queue import Queue, Empty

# ==========================================
# 1. PROJECT CONFIGURATION
# ==========================================

PROJECT_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

REID_PATH = os.path.join(PROJECT_ROOT, "reid")
sys.path.insert(0, REID_PATH)

# ==========================================
# 2. TRANSREID CONFIGURATION
# ==========================================

print("Loading TransReID...")

from transreid_live import match_person

print("TransReID loaded successfully!")

LIVE_CROP_DIR = os.path.join(REID_PATH, "live_test_crops")
os.makedirs(LIVE_CROP_DIR, exist_ok=True)

MAX_LIVE_CROPS = 20
live_crop_count = 0

# ==========================================
# 3. API CONFIGURATION
# ==========================================

API_URL = os.getenv("OFFICE_AI_API_URL", "").rstrip("/")
API_KEY = os.getenv("OFFICE_AI_API_KEY")

if not API_URL or not API_KEY:
    raise RuntimeError(
        "Set OFFICE_AI_API_URL and OFFICE_AI_API_KEY first."
    )

PROCESS_URL = API_URL + "/process-frame"
HEALTH_URL = API_URL + "/health"
RESET_URL = API_URL + "/reset-tracker"

HEADERS = {
    "x-api-key": API_KEY,
    "Content-Type": "image/jpeg"
}

# ==========================================
# 4. PERFORMANCE CONFIGURATION
# ==========================================

CAMERA_WIDTH = 640
CAMERA_HEIGHT = 360

FRAME_INTERVAL = 0.8
JPEG_QUALITY = 60
REQUEST_TIMEOUT = 30

REID_INTERVAL = 2.0

# ==========================================
# 5. SHARED STATE
# ==========================================

latest_result = None
latest_result_lock = threading.Lock()

latest_frame = None
latest_frame_lock = threading.Lock()

stop_event = threading.Event()

request_queue = Queue(maxsize=1)

frame_count = 0
success_count = 0
reid_count = 0
pose_count = 0

last_reid_time = {}
last_api_time = 0.0
last_error = None

# ==========================================
# 6. API CONNECTION CHECK
# ==========================================

print("\nConnecting to Office Monitoring AI...")

session = requests.Session()

try:
    response = session.get(
        HEALTH_URL,
        timeout=15
    )
    response.raise_for_status()

    health = response.json()

    print("\nAPI CONNECTED!")
    print("YOLO:", health.get("yolo"))
    print("MediaPipe:", health.get("mediapipe"))
    print("Device:", health.get("device"))

    reset = session.post(
        RESET_URL,
        headers=HEADERS,
        timeout=15
    )
    reset.raise_for_status()

    print("Tracker reset successfully!")

except Exception as e:
    session.close()
    raise RuntimeError(f"API connection failed: {e}")

# ==========================================
# 7. OPEN WEBCAM
# ==========================================

cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

if not cap.isOpened():
    session.close()
    raise RuntimeError("Laptop webcam could not be opened.")

cap.set(cv2.CAP_PROP_FRAME_WIDTH, CAMERA_WIDTH)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, CAMERA_HEIGHT)
cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

print("\nWebcam connected!")
print("Resolution:", CAMERA_WIDTH, "x", CAMERA_HEIGHT)
print("Press Q to stop.")

# ==========================================
# 8. BACKGROUND API WORKER
# ==========================================

def api_worker():

    global latest_result
    global success_count
    global last_api_time
    global last_error

    api_session = requests.Session()

    while not stop_event.is_set():

        try:
            item = request_queue.get(timeout=0.2)
        except Empty:
            continue

        if item is None:
            break

        frame, captured_at = item

        try:

            start_time = time.perf_counter()

            ok, encoded = cv2.imencode(
                ".jpg",
                frame,
                [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY]
            )

            if not ok:
                continue

            response = api_session.post(
                PROCESS_URL,
                data=encoded.tobytes(),
                headers=HEADERS,
                timeout=REQUEST_TIMEOUT
            )

            response.raise_for_status()

            data = response.json()

            api_time = time.perf_counter() - start_time

            annotated_b64 = data.get("annotated_frame")

            server_frame = None

            if annotated_b64:

                image_bytes = base64.b64decode(annotated_b64)

                image_array = np.frombuffer(
                    image_bytes,
                    dtype=np.uint8
                )

                server_frame = cv2.imdecode(
                    image_array,
                    cv2.IMREAD_COLOR
                )

            detections = data.get("detections", [])

            pose_total = sum(
                1 for person in detections
                if person.get("pose_detected", False)
            )

            result_item = {
                "data": data,
                "server_frame": server_frame,
                "api_time": api_time,
                "pose_count": pose_total,
                "captured_at": captured_at
            }

            with latest_result_lock:
                latest_result = result_item

            success_count += 1
            last_api_time = api_time
            last_error = None

        except Exception as e:

            last_error = str(e)
            print("\nAPI worker error:", last_error)

    api_session.close()

# Start background worker
worker = threading.Thread(
    target=api_worker,
    daemon=True
)
worker.start()

# ==========================================
# 9. TRANSREID PROCESSING
# ==========================================

def process_reid(detections):

    global live_crop_count
    global reid_count

    labels = {}

    for person in detections:

        track_id = person.get("track_id")
        crop_b64 = person.get("person_crop")

        if track_id is None or not crop_b64:
            continue

        current_time = time.time()

        previous_time = last_reid_time.get(track_id, 0)

        if current_time - previous_time < REID_INTERVAL:
            continue

        try:

            crop_bytes = base64.b64decode(crop_b64)

            crop_array = np.frombuffer(
                crop_bytes,
                dtype=np.uint8
            )

            crop = cv2.imdecode(
                crop_array,
                cv2.IMREAD_COLOR
            )

            if crop is None:
                continue

            last_reid_time[track_id] = current_time

            if live_crop_count < MAX_LIVE_CROPS:

                crop_path = os.path.join(
                    LIVE_CROP_DIR,
                    f"live_{live_crop_count:02d}_track_{track_id}.jpg"
                )

                if cv2.imwrite(crop_path, crop):
                    live_crop_count += 1

            candidates = match_person(
                crop,
                top_k=3
            )

            if candidates:

                best_track, similarity = candidates[0]

                labels[track_id] = (
                    f"Candidate {best_track} "
                    f"({similarity:.3f})"
                )

                reid_count += 1

                print(
                    "TransReID candidate:",
                    labels[track_id],
                    "| NOT VERIFIED"
                )

        except Exception as e:
            print("ReID error:", e)

    return labels
# ==========================================
# TERMINAL AI OUTPUT
# ==========================================

def print_ai_terminal_output(data, api_time):

    detections = data.get("detections", [])

    print("\n" + "=" * 65)
    print("          OFFICE MONITORING AI - LIVE ANALYSIS")
    print("=" * 65)

    print(f"People detected       : {data.get('person_count', 0)}")
    print(f"Pose detected         : {sum(1 for p in detections if p.get('pose_detected', False))}")
    print(f"API processing time   : {api_time:.2f} sec")

    for person in detections:

        track_id = person.get("track_id", "Unknown")
        yolo_conf = person.get("confidence")
        pose_detected = person.get("pose_detected", False)
        landmarks = person.get("pose_landmarks_count", 0)

        rgb_status = person.get("rgb_status", "Unknown")
        rgb_frames = person.get("rgb_frames_collected", 0)

        rgb_action = person.get("rgb_action")
        rgb_confidence = person.get("rgb_action_confidence")

        print("\n" + "-" * 65)
        print(f"TRACK ID              : {track_id}")

        if yolo_conf is not None:
            print(f"YOLO Confidence       : {yolo_conf:.2%}")

        print(f"Pose Detected         : {'YES' if pose_detected else 'NO'}")
        print(f"Pose Landmarks        : {landmarks}")

        print(f"RGB Status            : {rgb_status}")
        print(f"RGB Frames            : {rgb_frames}/16")

        if rgb_action:
            print(f"RGB Action            : {rgb_action}")

            if rgb_confidence is not None:
                print(f"RGB Model Score       : {rgb_confidence:.2%}")
        else:
            print("RGB Action            : Pending")

        top5 = person.get("rgb_top5", [])

        if top5:
            print("RGB Top Predictions  :")

            for item in top5[:3]:
                print(
                    f"   - {item.get('action')}: "
                    f"{item.get('confidence', 0):.2%}"
                )

    print("=" * 65)

# ==========================================
# 10. DRAW AI INFORMATION
# ==========================================

def draw_ai_overlay(frame, detections, reid_labels):

    for person in detections:

        bbox = person.get("bbox")
        track_id = person.get("track_id")

        if not bbox or len(bbox) != 4:
            continue

        x1, y1, x2, y2 = map(int, bbox)

        rgb_action = person.get("rgb_action")
        rgb_confidence = person.get("rgb_action_confidence")
        rgb_status = person.get("rgb_status")

        pose_detected = person.get("pose_detected", False)

        if rgb_action and rgb_confidence is not None:

            label = (
                f"Track {track_id} | "
                f"{rgb_action} ({rgb_confidence:.1%})"
            )

        else:

            collected = person.get("rgb_frames_collected", 0)

            label = (
                f"Track {track_id} | "
                f"RGB {collected}/16"
            )

        cv2.rectangle(
            frame,
            (x1, y1),
            (x2, y2),
            (0, 255, 0),
            2
        )

        cv2.putText(
            frame,
            label,
            (x1, max(20, y1 - 10)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (0, 255, 0),
            2
        )

        pose_label = (
            "Pose: Detected"
            if pose_detected
            else "Pose: Not detected"
        )

        cv2.putText(
            frame,
            pose_label,
            (x1, min(frame.shape[0] - 10, y2 + 20)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.45,
            (255, 255, 0),
            1
        )

        if track_id in reid_labels:

            cv2.putText(
                frame,
                reid_labels[track_id],
                (x1, min(frame.shape[0] - 25, y2 + 40)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.4,
                (255, 200, 0),
                1
            )

    return frame


# ==========================================
# 11. MAIN WEBCAM LOOP
# ==========================================

last_request_time = 0
last_displayed_result = None
last_terminal_result_time = None

try:

    while True:

        ret, camera_frame = cap.read()

        if not ret:
            print("Webcam capture failed.")
            break

        current_time = time.time()

        # Keep latest camera frame available
        with latest_frame_lock:
            latest_frame = camera_frame.copy()

        # Send a frame only if the worker is ready
        if (
            current_time - last_request_time >= FRAME_INTERVAL
            and request_queue.empty()
        ):

            request_queue.put_nowait(
                (camera_frame.copy(), current_time)
            )

            last_request_time = current_time
            frame_count += 1

        # Get newest processed AI result
        with latest_result_lock:

            if latest_result is not None:
                last_displayed_result = latest_result

        # Print only when a NEW API result arrives
        if last_displayed_result is not None:

            result_time = last_displayed_result["captured_at"]

            if result_time != last_terminal_result_time:

                print_ai_terminal_output(
                    last_displayed_result["data"],
                    last_displayed_result["api_time"]
                )

                last_terminal_result_time = result_time

        # Display latest AI result
        if last_displayed_result is not None:

            result_data = last_displayed_result["data"]

            display_frame = last_displayed_result["server_frame"]

            if display_frame is None:
                display_frame = camera_frame.copy()
            else:
                display_frame = display_frame.copy()

            detections = result_data.get("detections", [])

            reid_labels = process_reid(detections)

            display_frame = draw_ai_overlay(
                display_frame,
                detections,
                reid_labels
            )

            people = result_data.get("person_count", 0)
            poses = last_displayed_result["pose_count"]
            api_time = last_displayed_result["api_time"]

            cv2.putText(
                display_frame,
                f"People: {people} | Poses: {poses}",
                (10, 25),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 255),
                2
            )

            cv2.putText(
                display_frame,
                f"API: {api_time:.2f}s",
                (10, 50),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 255),
                2
            )

            cv2.putText(
                display_frame,
                "Office Monitoring AI",
                (10, 75),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

        else:

            display_frame = camera_frame.copy()

            cv2.putText(
                display_frame,
                "Waiting for AI response...",
                (20, 35),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 255, 255),
                2
            )

        cv2.imshow(
            "Office Monitoring AI - Live",
            display_frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):

            print("\nMonitoring stopped by user.")
            break

finally:

    stop_event.set()

    try:
        request_queue.put_nowait(None)
    except:
        pass

    worker.join(timeout=5)

    cap.release()
    session.close()
    cv2.destroyAllWindows()

    print("\n========== SESSION SUMMARY ==========")

    print("Captured frames:", frame_count)
    print("Successfully processed frames:", success_count)
    print("TransReID candidates:", reid_count)
    print("Live crops saved:", live_crop_count)
    print("Crop folder:", LIVE_CROP_DIR)

    print("Last API response:", round(last_api_time, 2), "seconds")

    print("\nMonitoring session ended.")
