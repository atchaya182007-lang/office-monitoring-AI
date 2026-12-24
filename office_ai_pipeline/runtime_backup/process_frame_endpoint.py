@app.post("/process-frame")
async def process_frame(request: Request):

    image_bytes = await request.body()

    if not image_bytes:
        raise HTTPException(400, "Empty frame received")

    np_array = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(np_array, cv2.IMREAD_COLOR)

    if frame is None:
        raise HTTPException(400, "Invalid image frame")

    with inference_lock:

        results = yolo_model.track(
            frame,
            persist=True,
            tracker="bytetrack.yaml",
            classes=[0],
            conf=0.25,
            device=0 if torch.cuda.is_available() else "cpu",
            verbose=False
        )

        result = results[0]
        annotated = result.plot()

        detections = []
        boxes = result.boxes

        if boxes is not None and len(boxes) > 0:

            xyxy = boxes.xyxy.cpu().numpy()

            track_ids = (
                boxes.id.cpu().numpy().astype(int)
                if boxes.id is not None
                else [None] * len(xyxy)
            )

            confidences = boxes.conf.cpu().numpy()

            for box, track_id, confidence in zip(
                xyxy, track_ids, confidences
            ):

                x1, y1, x2, y2 = map(int, box)

                h, w = frame.shape[:2]

                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w, x2), min(h, y2)

                if x2 <= x1 or y2 <= y1:
                    continue

                person_crop = frame[y1:y2, x1:x2]

                pose_detected = False

                if (
                    person_crop.shape[0] >= 50
                    and person_crop.shape[1] >= 25
                ):

                    # MediaPipe pose
                    rgb = cv2.cvtColor(
                        person_crop, cv2.COLOR_BGR2RGB
                    )
                    rgb = np.ascontiguousarray(rgb)

                    mp_image = vision.MpImage(
                        image_format=vision.ImageFormat.SRGB,
                        data=rgb
                    )

                    pose_result = pose_detector.detect(mp_image)

                    if pose_result.pose_landmarks:

                        draw_person_pose(
                            annotated,
                            pose_result.pose_landmarks[0],
                            x1, y1, x2, y2
                        )

                        pose_detected = True

                # RGB action recognition
                rgb_action = None
                rgb_confidence = None
                rgb_top5 = []
                rgb_status = "waiting_for_track_id"

                if track_id is not None:

                    track_id = int(track_id)

                    if (
                        person_crop.shape[0] >= 50
                        and person_crop.shape[1] >= 25
                    ):

                        rgb_frame_buffers[track_id].append(
                            person_crop.copy()
                        )

                        buffer_count = len(
                            rgb_frame_buffers[track_id]
                        )

                        now = time.time()

                        if buffer_count < RGB_SEQUENCE_LENGTH:
                            rgb_status = "collecting_frames"

                        else:

                            last_time = rgb_last_inference.get(
                                track_id, 0
                            )

                            if now - last_time >= RGB_INFERENCE_INTERVAL:

                                predictions = predict_rgb_action(
                                    list(rgb_frame_buffers[track_id])
                                )

                                rgb_predictions[track_id] = predictions
                                rgb_last_inference[track_id] = now

                            if track_id in rgb_predictions:

                                prediction = rgb_predictions[track_id]

                                rgb_action = prediction[0]["action"]
                                rgb_confidence = prediction[0]["confidence"]
                                rgb_top5 = prediction
                                rgb_status = "prediction_available"

                            else:
                                rgb_status = "inference_pending"

                    else:
                        rgb_status = "crop_too_small"

                detections.append({
                    "track_id": track_id,
                    "bbox": [x1, y1, x2, y2],
                    "confidence": float(confidence),
                    "pose_detected": pose_detected,

                    "rgb_status": rgb_status,
                    "rgb_frames_collected": (
                        len(rgb_frame_buffers[track_id])
                        if track_id is not None else 0
                    ),
                    "rgb_action": rgb_action,
                    "rgb_action_confidence": rgb_confidence,
                    "rgb_top5": rgb_top5
                })

        success, encoded = cv2.imencode(
            ".jpg",
            annotated,
            [cv2.IMWRITE_JPEG_QUALITY, 80]
        )

        if not success:
            raise HTTPException(500, "Frame encoding failed")

        image_base64 = base64.b64encode(
            encoded.tobytes()
        ).decode("utf-8")

    return {
        "status": "success",
        "detections": detections,
        "person_count": len(detections),
        "annotated_frame": image_base64
    }
