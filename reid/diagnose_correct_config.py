
import os
import sys
import torch

BASE = r"E:\office monitor ai\reid\TransReID_official"
CHECKPOINT = r"E:\office monitor ai\models\vit_transreid_msmt.pth"

sys.path.insert(0, BASE)

from config import cfg
from model.make_model import make_model

CONFIG = os.path.join(
    BASE, "configs", "MSMT17", "vit_transreid_stride.yml"
)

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

print("Checkpoint camera count:", camera_num)
print("Configured stride:", cfg.MODEL.STRIDE_SIZE)
print("SIE_CAMERA:", cfg.MODEL.SIE_CAMERA)
print("Input size:", cfg.INPUT.SIZE_TEST)

model = make_model(
    cfg,
    num_classes,
    camera_num=camera_num,
    view_num=0
)

model_state = model.state_dict()

print("\n========== SHAPE VERIFICATION ==========")

for key in ["base.pos_embed", "base.sie_embed"]:
    print("\n", key)
    print("Checkpoint:", tuple(checkpoint[key].shape))
    print("Model:", tuple(model_state[key].shape))
    print("Match:", checkpoint[key].shape == model_state[key].shape)
