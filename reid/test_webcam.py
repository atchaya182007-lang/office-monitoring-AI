
import cv2

print("Opening laptop webcam...")

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Webcam not detected!")
    exit()

print("SUCCESS: Webcam connected!")
print("Press Q to close the webcam window.")

while True:
    ret, frame = cap.read()

    if not ret:
        print("Failed to read webcam frame.")
        break

    cv2.imshow("Office Monitoring AI - Webcam Test", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()

print("Webcam test completed.")
