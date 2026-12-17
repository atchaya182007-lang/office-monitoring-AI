
import cv2
import requests
import time

API_URL = "https://address-entry-disk-allowing.trycloudflare.com/process-frame"
CAMERA_ID = 0
SEND_INTERVAL = 0.5

def main():
    camera = cv2.VideoCapture(CAMERA_ID, cv2.CAP_DSHOW)

    if not camera.isOpened():
        print("Camera could not be opened!")
        return

    print("Webcam started. Press Q to quit.")

    last_sent = 0

    while True:
        success, frame = camera.read()

        if not success:
            print("Cannot read webcam frame.")
            break

        current_time = time.time()

        if current_time - last_sent >= SEND_INTERVAL:
            try:
                resized = cv2.resize(frame, (640, 480))
                _, buffer = cv2.imencode(".jpg", resized)

                response = requests.post(
                    API_URL,
                    files={
                        "frame": (
                            "webcam.jpg",
                            buffer.tobytes(),
                            "image/jpeg"
                        )
                    },
                    timeout=30
                )

                data = response.json()

                if data.get("status") == "success":
                    persons = data.get("persons", [])

                    print(
                        "Persons:", data.get("person_count"),
                        "| Track IDs:",
                        [p.get("track_id") for p in persons]
                    )

                    for person in persons:
                        x1, y1, x2, y2 = person["bbox"]
                        track_id = person.get("track_id")

                        cv2.rectangle(
                            resized,
                            (x1, y1),
                            (x2, y2),
                            (0, 255, 0),
                            2
                        )

                        label = f"ID: {track_id}"

                        cv2.putText(
                            resized,
                            label,
                            (x1, max(y1 - 10, 20)),
                            cv2.FONT_HERSHEY_SIMPLEX,
                            0.7,
                            (0, 255, 0),
                            2
                        )

                    frame = resized

                else:
                    print("API response:", data)

            except Exception as error:
                print("API Error:", error)

            last_sent = current_time

        cv2.imshow("Office Monitoring AI - Live Tracking", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    camera.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
