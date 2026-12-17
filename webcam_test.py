
import cv2

camera = cv2.VideoCapture(0)

if not camera.isOpened():
    print("Webcam not detected!")
    exit()

print("Webcam connected. Press Q to exit.")

while True:
    success, frame = camera.read()

    if not success:
        print("Frame capture failed")
        break

    cv2.imshow("Office Monitoring - Webcam Test", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

camera.release()
cv2.destroyAllWindows()
