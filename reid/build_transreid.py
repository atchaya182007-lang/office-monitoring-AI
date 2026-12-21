
import os
import sys
import torch

BASE = r"E:\office monitor ai\reid\TransReID_official"
CHECKPOINT = r"E:\office monitor ai\models\vit_transreid_msmt.pth"
CONFIG = os.path.join(
    BASE, "configs", "MSMT17", "vit_transreid_stride.yml"
)

sys.path.insert(0, BASE)

from config import cfg
from model.make_model import make_model

print("=" * 60)
print("BUILDING TRANSREID WITH CORRECT MSMT17 CONFIG")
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

model_state = model.state_dict()

missing = [
    k for k in model_state
    if k not in checkpoint
]

unexpected = [
    k for k in checkpoint
    if k not in model_state
]

mismatches = [
    (k, tuple(checkpoint[k].shape), tuple(model_state[k].shape))
    for k in model_state
    if k in checkpoint
    and checkpoint[k].shape != model_state[k].shape
]

print("\n========== COMPATIBILITY REPORT ==========")
print("Checkpoint parameters:", len(checkpoint))
print("Model parameters:", len(model_state))
print("Missing keys:", len(missing))
print("Unexpected keys:", len(unexpected))
print("Shape mismatches:", len(mismatches))

if missing or unexpected or mismatches:
    print("\nSTOP: Compatibility issue remains.")
    print("Missing:", missing[:10])
    print("Unexpected:", unexpected[:10])
    print("Mismatches:", mismatches[:10])
    raise RuntimeError("Checkpoint compatibility failed.")

model.load_state_dict(checkpoint, strict=True)
model.eval()

print("\nSUCCESS: Entire checkpoint loaded strictly!")
print("Model parameters loaded:", len(model.state_dict()))
print("Model device: CPU")
print("Model mode: Evaluation")
