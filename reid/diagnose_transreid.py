
import os
import sys
import torch

BASE = r"E:\office monitor ai\reid\TransReID_official"
CHECKPOINT = r"E:\office monitor ai\models\vit_transreid_msmt.pth"
CONFIG = os.path.join(BASE, "configs", "MSMT17", "vit_jpm.yml")

sys.path.insert(0, BASE)

from config import cfg
from model.make_model import make_model

cfg.merge_from_file(CONFIG)
cfg.defrost()
cfg.MODEL.PRETRAIN_CHOICE = "self"

checkpoint = torch.load(
    CHECKPOINT,
    map_location="cpu",
    weights_only=True
)

num_classes = checkpoint["classifier.weight"].shape[0]
model = make_model(cfg, num_classes, camera_num=0, view_num=0)

print("\n========== MODEL CONFIGURATION ==========")
print(cfg.MODEL)

print("\n========== INPUT CONFIGURATION ==========")
print(cfg.INPUT)

print("\n========== CHECKPOINT EMBEDDINGS ==========")
for key in checkpoint:
    if any(x in key for x in ["pos_embed", "sie_embed", "cls_token"]):
        print(key, tuple(checkpoint[key].shape))

print("\n========== MODEL EMBEDDINGS ==========")
for key, value in model.state_dict().items():
    if any(x in key for x in ["pos_embed", "sie_embed", "cls_token"]):
        print(key, tuple(value.shape))
