
import cv2
import requests
import time
import os
import sys
import base64
import numpy as np

# ==========================================
# 1. TRANSREID CONFIGURATION
# ==========================================

PROJECT_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

REID_PATH = os.path.join(PROJECT_ROOT, "reid")
sys.path.insert(0, REID_PATH)

print("Loading TransReID...")

from transreid_live import match_person

print("TransReID ready!")

# ==========================================
# 2. LIVE CROP COLLECTION
# ==========================================

LIVE_CROP_DIR = os.path.join(
    REID_PATH, "live_test_crops"
)

os.makedirs(LIVE_CROP_DIR, exist_ok=True)

MAX_LIVE_CROPS = 20
live_crop_count = 0

print("Live crop directory:", LIVE_CROP_DIR)

# ==========================================
# 3. API CONFIGURATION
# ==========================================

API_URL = "https://interactions-offer-lawsuit-mistress.trycloudflare.com"

API_KEY = os.getenv("OFFICE_AI_API_KEY")

if not API_KEY:
    raise RuntimeError(
        "API key missing! Set OFFICE_AI_API_KEY in PowerShell."
    )

PROCESS_URL = API_URL + "/process-frame"
HEALTH_URL = API_URL + "/health"
RESET_URL = API_URL + "/reset-tracker"

HEADERS = {
    "x-api-key": API_KEY
}

# ==========================================
# 4. SESSION CONFIGURATION
# ==========================================

FRAME_INTERVAL = 0.4
JPEG_QUALITY = 70
REQUEST_TIMEOUT = 60

REID_INTERVAL = 2.0
last_reid_time = {}

session = requests.Session()

# ==========================================
# 5. CHECK API CONNECTION
# ==========================================

print("\nConnecting to Office Monitoring AI...")

try:
    response = session.get(
        HEALTH_URL,
        timeout=30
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
        timeout=30
    )

    reset.raise_for_status()

    print("Tracker reset successfully.")

except Exception as e:
    print("API connection failed:", e)
    session.close()
    raise SystemExit

# ==========================================
# 6. OPEN LAPTOP WEBCAM
# ==========================================

cap = cv2.VideoCapture(
    0,
    cv2.CAP_DSHOW
)

if not cap.isOpened():

    print("ERROR: Laptop webcam could not be opened")

    session.close()
    raise SystemExit

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

print("\nWebcam connected successfully!")
print("Press Q to stop monitoring.")
print(f"Collecting up to {MAX_LIVE_CROPS} live person crops.")

# ==========================================
# 7. LIVE FRAME PROCESSING
# ==========================================

last_request_time = 0

frame_count = 0
success_count = 0
reid_count = 0

try:

    while True:

        ret, frame = cap.read()

        if not ret:

            print("Webcam frame capture failed")
            break

        current_time = time.time()

        if current_time - last_request_time >= FRAME_INTERVAL:

            last_request_time = current_time

            try:

                success, buffer = cv2.imencode(
                    ".jpg",
                    frame,
                    [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY]
                )

                if not success:
                    continue

                # Send webcam frame to Colab API
                result = session.post(
                    PROCESS_URL,
                    files={
                        "file": (
                            "frame.jpg",
                            buffer.tobytes(),
                            "image/jpeg"
                        )
                    },
                    headers=HEADERS,
                    timeout=REQUEST_TIMEOUT
                )

                result.raise_for_status()

                data = result.json()

                frame_count += 1
                success_count += 1

                # ==================================
                # 8. PROCESS PERSON DETECTIONS
                # ==================================

                for person in data.get("detections", []):

                    bbox = person.get("bbox")
                    track_id = person.get("track_id")

                    if not bbox or len(bbox) != 4:
                        continue

                    x1, y1, x2, y2 = map(int, bbox)

                    label = f"Person {track_id}"

                    # ==================================
                    # 9. TRANSREID PERSON MATCHING
                    # ==================================

                    crop_b64 = person.get("person_crop")

                    if crop_b64 and track_id is not None:

                        last_time = last_reid_time.get(
                            track_id, 0
                        )

                        if current_time - last_time >= REID_INTERVAL:

                            try:

                                crop_bytes = base64.b64decode(
                                    crop_b64
                                )

                                crop_array = np.frombuffer(
                                    crop_bytes,
                                    dtype=np.uint8
                                )

                                crop = cv2.imdecode(
                                    crop_array,
                                    cv2.IMREAD_COLOR
                                )

                                if crop is not None:

                                    # Save first 20 live crops
                                    if live_crop_count < MAX_LIVE_CROPS:

                                        crop_path = os.path.join(
                                            LIVE_CROP_DIR,
                                            f"live_{live_crop_count:02d}_track_{track_id}.jpg"
                                        )

                                        saved = cv2.imwrite(
                                            crop_path,
                                            crop
                                        )

                                        if saved:

                                            live_crop_count += 1

                                            print(
                                                "Saved live crop:",
                                                crop_path
                                            )

                                    # TransReID matching
                                    candidates = match_person(
                                        crop,
                                        top_k=3
                                    )

                                    last_reid_time[track_id] = (
                                        current_time
                                    )

                                    if candidates:

                                        best_track, similarity = (
                                            candidates[0]
                                        )

                                        label = (
                                            f"Live {track_id} -> "
                                            f"{best_track} "
                                            f"({similarity:.3f})"
                                        )

                                        reid_count += 1

                                        print(
                                            "TransReID:",
                                            label,
                                            "| UNVERIFIED CANDIDATE"
                                        )

                            except Exception as reid_error:

                                print(
                                    "TransReID error:",
                                    reid_error
                                )

                    # ==================================
                    # 10. DRAW PERSON BOUNDING BOX
                    # ==================================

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

                # ==================================
                # 11. FRAME SUMMARY
                # ==================================

                print(
                    f"Frame: {frame_count} | "
                    f"People: {data.get('person_count', 0)} | "
                    f"Poses: {data.get('pose_count', 0)} | "
                    f"ReID matches: {reid_count} | "
                    f"Saved crops: {live_crop_count}/{MAX_LIVE_CROPS}"
                )

            except requests.exceptions.HTTPError as e:

                print(
                    "API HTTP error:",
                    e.response.status_code,
                    e.response.text[:300]
                    if e.response is not None else str(e)
                )

            except requests.exceptions.RequestException as e:

                print("Network error:", e)

            except Exception as e:

                print("Frame processing error:", e)

        # Show webcam
        cv2.imshow(
            "Office Monitoring AI - TransReID Live",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):

            print("Monitoring stopped by user.")
            break

finally:

    cap.release()
    session.close()
    cv2.destroyAllWindows()

    print("\n========== SESSION SUMMARY ==========")

    print("Successfully processed frames:", success_count)
    print("TransReID matching attempts:", reid_count)
    print("Live crops saved:", live_crop_count)

    print("Crop folder:", LIVE_CROP_DIR)

    print("Monitoring session ended.")
