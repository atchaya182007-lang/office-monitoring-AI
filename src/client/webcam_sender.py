
import cv2
import requests
import time

# Colab Cloudflare API endpoint
API_URL = "https://address-entry-disk-allowing.trycloudflare.com/process-frame"

# Webcam configuration
CAMERA_ID = 0
SEND_INTERVAL = 0.5


def main():

    # Connect webcam using Windows DirectShow
    camera = cv2.VideoCapture(CAMERA_ID, cv2.CAP_DSHOW)

    if not camera.isOpened():
        print("Webcam not detected!")
        return

    camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    camera.set(cv2.CAP_PROP_FPS, 15)

    time.sleep(1)

    print("================================")
    print("OFFICE MONITORING AI")
    print("================================")
    print("Webcam connected!")
    print("Connecting to Colab YOLO server...")
    print("Press Q to exit.")

    last_sent_time = 0

    while True:

        success, frame = camera.read()

        if not success:
            print("Frame capture failed! Retrying...")
            time.sleep(0.2)
            continue

        current_time = time.time()

        # Send frames every 0.5 seconds
        if current_time - last_sent_time >= SEND_INTERVAL:

            encode_success, buffer = cv2.imencode(
                ".jpg",
                frame,
                [cv2.IMWRITE_JPEG_QUALITY, 80]
            )

            if encode_success:

                try:

                    response = requests.post(
                        API_URL,
                        files={
                            "frame": (
                                "webcam.jpg",
                                buffer.tobytes(),
                                "image/jpeg"
                            )
                        },
                        timeout=10
                    )

                    if response.status_code == 200:

                        result = response.json()

                        person_count = result.get(
                            "person_count", 0
                        )

                        print("\n-----------------------------")
                        print("LIVE OFFICE MONITORING")
                        print("-----------------------------")

                        print(
                            "Persons detected:",
                            person_count
                        )

                        # Draw bounding boxes
                        for index, person in enumerate(
                            result.get("persons", [])
                        ):

                            x1, y1, x2, y2 = person["bbox"]

                            confidence = person["confidence"]

                            cv2.rectangle(
                                frame,
                                (x1, y1),
                                (x2, y2),
                                (0, 255, 0),
                                2
                            )

                            label = (
                                f"Person {index + 1} "
                                f"({confidence:.2f})"
                            )

                            cv2.putText(
                                frame,
                                label,
                                (x1, max(y1 - 10, 20)),
                                cv2.FONT_HERSHEY_SIMPLEX,
                                0.6,
                                (0, 255, 0),
                                2
                            )

                            print(
                                f"Person {index + 1}: "
                                f"BBox={[x1, y1, x2, y2]} "
                                f"Confidence={confidence}"
                            )

                    else:

                        print(
                            "Server error:",
                            response.status_code
                        )

                        print(response.text)

                except requests.exceptions.RequestException as error:

                    print("Connection error:", error)

            last_sent_time = current_time

        # Display webcam with latest detection boxes
        cv2.imshow(
            "Office Monitoring AI - Live Person Detection",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    camera.release()
    cv2.destroyAllWindows()

    print("Webcam disconnected.")


if __name__ == "__main__":
    main()
