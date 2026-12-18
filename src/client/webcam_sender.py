
import cv2
import requests
import base64
import numpy as np
import time

# ==========================================
# 1. API CONFIGURATION
# ==========================================

API_URL = "https://mate-exp-incorporated-intensive.trycloudflare.com"

# Paste the TEMPORARY API_KEY generated in Colab
API_KEY = "PASTE_YOUR_TEMPORARY_API_KEY_HERE"

PROCESS_URL = API_URL + "/process-frame"
HEALTH_URL = API_URL + "/health"

HEADERS = {
    "Content-Type": "image/jpeg",
    "x-api-key": API_KEY
}

# ==========================================
# 2. SESSION CONFIGURATION
# ==========================================

FRAME_INTERVAL = 0.4
JPEG_QUALITY = 70
REQUEST_TIMEOUT = 60

session = requests.Session()

# ==========================================
# 3. CHECK API CONNECTION
# ==========================================

print("Connecting to Office Monitoring AI...")

try:
    response = session.get(
        HEALTH_URL,
        timeout=30
    )

    response.raise_for_status()

    health = response.json()

    print("\nAPI CONNECTED")
    print("YOLO:", health.get("yolo"))
    print("TransReID:", health.get("transreid"))
    print("MediaPipe:", health.get("mediapipe"))
    print("Device:", health.get("device"))

except Exception as e:
    print("API connection failed:", e)
    raise SystemExit

# ==========================================
# 4. OPEN LAPTOP WEBCAM
# ==========================================

cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

if not cap.isOpened():
    print("ERROR: Laptop webcam could not be opened")
    raise SystemExit

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

print("\nWebcam connected successfully!")
print("Press Q to stop monitoring.")

# ==========================================
# 5. LIVE FRAME PROCESSING
# ==========================================

last_request_time = 0
frame_count = 0
success_count = 0

try:

    while True:

        ret, frame = cap.read()

        if not ret:
            print("Webcam frame capture failed")
            break

        current_time = time.time()

        # Send frames at controlled interval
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

                result = session.post(
                    PROCESS_URL,
                    data=buffer.tobytes(),
                    headers=HEADERS,
                    timeout=REQUEST_TIMEOUT
                )

                result.raise_for_status()

                data = result.json()

                frame_count += 1
                success_count += 1

                # Decode AI annotated image
                encoded = data.get("annotated_frame")

                if encoded:

                    image_bytes = base64.b64decode(encoded)

                    image_array = np.frombuffer(
                        image_bytes,
                        dtype=np.uint8
                    )

                    processed_frame = cv2.imdecode(
                        image_array,
                        cv2.IMREAD_COLOR
                    )

                    if processed_frame is not None:
                        frame = processed_frame

                # Display monitoring information
                detections = data.get("detections", [])

                print(
                    f"Frame: {frame_count} | "
                    f"People: {data.get('person_count', 0)} | "
                    f"Successful requests: {success_count}"
                )

                for person in detections:

                    print(
                        "Temporary ID:",
                        person.get("track_id"),
                        "| Persistent ID:",
                        person.get("persistent_id"),
                        "| ReID:",
                        person.get("reid_status"),
                        "| Similarity:",
                        person.get("similarity"),
                        "| Pose:",
                        person.get("pose_detected")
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

        # Show live annotated frame
        cv2.imshow(
            "Office Monitoring AI - Live CCTV",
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
    print("Monitoring session ended.")
