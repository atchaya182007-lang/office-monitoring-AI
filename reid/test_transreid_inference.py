
import os
import sys
import torch
import numpy as np

from PIL import Image

# --------------------------------------------------
# PATHS
# --------------------------------------------------

PROJECT = r"E:\office monitor ai"

BASE = os.path.join(PROJECT, "reid", "TransReID_official")
CHECKPOINT = os.path.join(PROJECT, "models", "vit_transreid_msmt.pth")
CONFIG = os.path.join(BASE, "configs", "MSMT17", "vit_transreid_stride.yml")
CROP_FOLDER = os.path.join(PROJECT, "reid", "person_crops")

sys.path.insert(0, BASE)

from config import cfg
from model.make_model import make_model

# --------------------------------------------------
# BUILD MODEL
# --------------------------------------------------

print("=" * 60)
print("TRANSREID REAL CROP INFERENCE TEST")
print("=" * 60)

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
model.eval()

print("Model loaded successfully!")

# --------------------------------------------------
# FIND ONE REAL PERSON CROP
# --------------------------------------------------

image_path = None

for root, dirs, files in os.walk(CROP_FOLDER):
    dirs.sort()
    for file in sorted(files):
        if file.lower().endswith((".jpg", ".jpeg", ".png")):
            image_path = os.path.join(root, file)
            break
    if image_path:
        break

if image_path is None:
    raise FileNotFoundError("No person crop images found!")

print("\nTest image:", image_path)

# --------------------------------------------------
# IMAGE PREPROCESSING
# --------------------------------------------------

image = Image.open(image_path).convert("RGB")

height, width = cfg.INPUT.SIZE_TEST
image = image.resize((width, height), Image.Resampling.BICUBIC)

image_array = np.asarray(image, dtype=np.float32) / 255.0

image_tensor = torch.from_numpy(image_array)
image_tensor = image_tensor.permute(2, 0, 1)

mean = torch.tensor(cfg.INPUT.PIXEL_MEAN).view(3, 1, 1)
std = torch.tensor(cfg.INPUT.PIXEL_STD).view(3, 1, 1)

image_tensor = (image_tensor - mean) / std
image_tensor = image_tensor.unsqueeze(0)

# Temporary camera label for this test
camera_label = torch.tensor([0], dtype=torch.long)

# --------------------------------------------------
# RUN INFERENCE
# --------------------------------------------------

print("\nRunning TransReID inference...")

with torch.no_grad():
    embedding = model(
        image_tensor,
        cam_label=camera_label
    )

# --------------------------------------------------
# VALIDATE OUTPUT
# --------------------------------------------------

if isinstance(embedding, (tuple, list)):
    embedding = embedding[0]

if isinstance(embedding, dict):
    raise RuntimeError(
        f"Model returned a dictionary: {embedding.keys()}"
    )

embedding = embedding.detach().cpu().numpy()

print("\n========== INFERENCE RESULTS ==========")
print("Embedding shape:", embedding.shape)
print("Data type:", embedding.dtype)
print("All values finite:", np.isfinite(embedding).all())
print("Embedding norm:", np.linalg.norm(embedding))
print("Sample values:", embedding.flatten()[:10])

if not np.isfinite(embedding).all():
    raise RuntimeError("Invalid embedding values detected!")

np.save(
    os.path.join(PROJECT, "reid", "test_embedding.npy"),
    embedding
)

print("\nSUCCESS: First real crop inference completed!")
print("Saved: reid/test_embedding.npy")
