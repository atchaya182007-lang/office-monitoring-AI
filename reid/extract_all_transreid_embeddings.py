
import os
import sys
import csv
import torch
import numpy as np

from PIL import Image

# ==========================================
# PATHS
# ==========================================

PROJECT = r"E:\office monitor ai"

BASE = os.path.join(PROJECT, "reid", "TransReID_official")
CHECKPOINT = os.path.join(
    PROJECT, "models", "vit_transreid_msmt.pth"
)

CONFIG = os.path.join(
    BASE, "configs", "MSMT17", "vit_transreid_stride.yml"
)

CROP_FOLDER = os.path.join(
    PROJECT, "reid", "person_crops"
)

OUTPUT_FOLDER = os.path.join(
    PROJECT, "reid", "outputs"
)

os.makedirs(OUTPUT_FOLDER, exist_ok=True)

sys.path.insert(0, BASE)

from config import cfg
from model.make_model import make_model

# ==========================================
# DEVICE
# ==========================================

device = torch.device("cpu")

print("=" * 60)
print("TRANSREID - ALL PERSON CROP EMBEDDINGS")
print("=" * 60)

# ==========================================
# LOAD CONFIG AND CHECKPOINT
# ==========================================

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

print("Model loaded successfully!")
print("Device:", device)

# ==========================================
# COLLECT ALL IMAGES
# ==========================================

image_paths = []

for root, dirs, files in os.walk(CROP_FOLDER):
    dirs.sort()

    for file in sorted(files):
        if file.lower().endswith((".jpg", ".jpeg", ".png")):
            image_paths.append(os.path.join(root, file))

image_paths.sort()

print("\nTotal crops found:", len(image_paths))

if not image_paths:
    raise RuntimeError("No person crops found!")

# ==========================================
# IMAGE PREPROCESSING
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

def preprocess_image(image_path):

    image = Image.open(image_path).convert("RGB")

    image = image.resize(
        (width, height),
        Image.Resampling.BICUBIC
    )

    image_array = np.asarray(
        image,
        dtype=np.float32
    ) / 255.0

    tensor = torch.from_numpy(image_array)
    tensor = tensor.permute(2, 0, 1)

    tensor = (tensor - mean) / std

    return tensor.unsqueeze(0)

# ==========================================
# INFERENCE
# ==========================================

embeddings = []
manifest = []
failed = []

camera_label = torch.tensor([0], dtype=torch.long)

for index, image_path in enumerate(image_paths):

    try:

        image_tensor = preprocess_image(image_path)

        with torch.inference_mode():

            output = model(
                image_tensor.to(device),
                cam_label=camera_label.to(device)
            )

        if isinstance(output, (tuple, list)):
            output = output[0]

        if isinstance(output, dict):
            raise RuntimeError("Unexpected dictionary output")

        embedding = output.detach().cpu().numpy().reshape(-1)

        if not np.isfinite(embedding).all():
            raise RuntimeError("Non-finite embedding values")

        if len(embedding) != 3840:
            raise RuntimeError(
                f"Unexpected embedding dimension: {len(embedding)}"
            )

        embeddings.append(embedding)

        relative_path = os.path.relpath(
            image_path, CROP_FOLDER
        )

        track_id = os.path.basename(
            os.path.dirname(image_path)
        )

        manifest.append({
            "embedding_index": len(embeddings) - 1,
            "track_id": track_id,
            "image_name": os.path.basename(image_path),
            "relative_path": relative_path
        })

        if (index + 1) % 10 == 0 or index + 1 == len(image_paths):
            print(
                f"Processed: {index + 1}/{len(image_paths)}"
            )

    except Exception as e:

        failed.append({
            "image": image_path,
            "error": str(e)
        })

# ==========================================
# SAVE RESULTS
# ==========================================

if not embeddings:
    raise RuntimeError("No embeddings generated!")

embedding_matrix = np.stack(embeddings).astype(np.float32)

norms = np.linalg.norm(
    embedding_matrix,
    axis=1,
    keepdims=True
)

normalized_embeddings = embedding_matrix / np.maximum(
    norms, 1e-12
)

embedding_path = os.path.join(
    OUTPUT_FOLDER,
    "day28_transreid_embeddings.npy"
)

normalized_path = os.path.join(
    OUTPUT_FOLDER,
    "day28_transreid_embeddings_l2.npy"
)

manifest_path = os.path.join(
    OUTPUT_FOLDER,
    "day28_transreid_manifest.csv"
)

np.save(embedding_path, embedding_matrix)
np.save(normalized_path, normalized_embeddings)

with open(
    manifest_path,
    "w",
    newline="",
    encoding="utf-8"
) as file:

    writer = csv.DictWriter(
        file,
        fieldnames=[
            "embedding_index",
            "track_id",
            "image_name",
            "relative_path"
        ]
    )

    writer.writeheader()
    writer.writerows(manifest)

# ==========================================
# FINAL REPORT
# ==========================================

print("\n" + "=" * 60)
print("TRANSREID EXTRACTION REPORT")
print("=" * 60)

print("Total images:", len(image_paths))
print("Successful embeddings:", len(embeddings))
print("Failed images:", len(failed))

print("Embedding matrix shape:", embedding_matrix.shape)
print("Data type:", embedding_matrix.dtype)

print(
    "All finite:",
    np.isfinite(embedding_matrix).all()
)

print(
    "All normalized rows have unit norm:",
    np.allclose(
        np.linalg.norm(normalized_embeddings, axis=1),
        1.0,
        atol=1e-5
    )
)

print("\nSaved files:")
print(embedding_path)
print(normalized_path)
print(manifest_path)

if failed:
    print("\nFailed images:")
    for item in failed:
        print(item)

print("\nEXTRACTION COMPLETED!")
