
import os
import sys
import csv
import torch
import cv2
import numpy as np

from PIL import Image

# ==========================================
# PATHS
# ==========================================

PROJECT = r"E:\office monitor ai"

BASE = os.path.join(PROJECT, "reid", "TransReID_official")
CHECKPOINT = os.path.join(PROJECT, "models", "vit_transreid_msmt.pth")

CONFIG = os.path.join(
    BASE, "configs", "MSMT17", "vit_transreid_stride.yml"
)

OUTPUT = os.path.join(PROJECT, "reid", "outputs")

EMBEDDINGS_PATH = os.path.join(
    OUTPUT, "day28_transreid_embeddings_l2.npy"
)

MANIFEST_PATH = os.path.join(
    OUTPUT, "day28_transreid_manifest.csv"
)

sys.path.insert(0, BASE)

from config import cfg
from model.make_model import make_model


# ==========================================
# LOAD MODEL
# ==========================================

device = torch.device("cpu")

cfg.merge_from_file(CONFIG)
cfg.defrost()
cfg.MODEL.PRETRAIN_CHOICE = "self"

checkpoint = torch.load(
    CHECKPOINT,
    map_location="cpu",
    weights_only=True
)

num_classes = checkpoint["classifier.weight"].shape[0]
camera_num = checkpoint["base.sie_embed"].shape[0]

model = make_model(
    cfg,
    num_classes,
    camera_num=camera_num,
    view_num=0
)

model.load_state_dict(checkpoint, strict=True)
model.to(device)
model.eval()

print("TransReID loaded successfully!")


# ==========================================
# PREPROCESSING
# ==========================================

height, width = cfg.INPUT.SIZE_TEST

mean = torch.tensor(
    cfg.INPUT.PIXEL_MEAN,
    dtype=torch.float32
).view(3, 1, 1)

std = torch.tensor(
    cfg.INPUT.PIXEL_STD,
    dtype=torch.float32
).view(3, 1, 1)

camera_label = torch.tensor([0], dtype=torch.long)


def preprocess_bgr(crop):

    if crop is None or crop.size == 0:
        raise ValueError("Empty person crop")

    rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)

    image = Image.fromarray(rgb)

    image = image.resize(
        (width, height),
        Image.Resampling.BICUBIC
    )

    array = np.asarray(
        image,
        dtype=np.float32
    ) / 255.0

    tensor = torch.from_numpy(array)
    tensor = tensor.permute(2, 0, 1)

    tensor = (tensor - mean) / std

    return tensor.unsqueeze(0)


# ==========================================
# EMBEDDING EXTRACTION
# ==========================================

def extract_embedding(crop):

    image_tensor = preprocess_bgr(crop)

    with torch.inference_mode():

        output = model(
            image_tensor.to(device),
            cam_label=camera_label.to(device)
        )

    if isinstance(output, (tuple, list)):
        output = output[0]

    embedding = output.detach().cpu().numpy().reshape(-1)

    if len(embedding) != 3840:
        raise ValueError(
            f"Unexpected embedding dimension: {len(embedding)}"
        )

    if not np.isfinite(embedding).all():
        raise ValueError("Invalid embedding values")

    norm = np.linalg.norm(embedding)

    if norm < 1e-12:
        raise ValueError("Zero embedding")

    return (embedding / norm).astype(np.float32)


# ==========================================
# BUILD 13-TRACK GALLERY
# ==========================================

embeddings = np.load(EMBEDDINGS_PATH)

gallery = {}

with open(MANIFEST_PATH, newline="", encoding="utf-8") as f:

    rows = list(csv.DictReader(f))

for row in rows:

    index = int(row["embedding_index"])
    track_id = row["track_id"]

    if track_id not in gallery:
        gallery[track_id] = []

    gallery[track_id].append(embeddings[index])


gallery_vectors = {}

for track_id, vectors in gallery.items():

    mean_vector = np.mean(
        np.stack(vectors),
        axis=0
    )

    mean_vector /= max(
        np.linalg.norm(mean_vector),
        1e-12
    )

    gallery_vectors[track_id] = mean_vector.astype(np.float32)


print("\n========== GALLERY ==========")
print("Reference tracks:", len(gallery_vectors))
print("Reference embeddings:", len(rows))
print("Embedding dimensions:", embeddings.shape[1])


# ==========================================
# MATCH LIVE CROP
# ==========================================

def match_person(crop, top_k=3):

    query = extract_embedding(crop)

    scores = []

    for track_id, reference in gallery_vectors.items():

        similarity = float(
            np.dot(query, reference)
        )

        scores.append((track_id, similarity))

    scores.sort(
        key=lambda x: x[1],
        reverse=True
    )

    return scores[:top_k]


# ==========================================
# TEST WITH A SAVED CROP
# ==========================================

if __name__ == "__main__":

    crop_root = os.path.join(
        PROJECT, "reid", "person_crops"
    )

    test_image = None

    for root, dirs, files in os.walk(crop_root):

        dirs.sort()

        for filename in sorted(files):

            if filename.lower().endswith(
                (".jpg", ".jpeg", ".png")
            ):

                test_image = os.path.join(
                    root, filename
                )
                break

        if test_image:
            break

    if test_image is None:
        raise RuntimeError("No test crop found")

    crop = cv2.imread(test_image)

    print("\nTest crop:", test_image)

    matches = match_person(crop)

    print("\n========== TRANSREID MATCH ==========")

    for rank, (track_id, score) in enumerate(
        matches, start=1
    ):

        print(
            f"Rank {rank}: {track_id} "
            f"| Cosine similarity: {score:.4f}"
        )

    print("\nStatus: REFERENCE MATCH CANDIDATES")
    print("Identity confirmation: NOT ESTABLISHED")
