import os
import torch
import yaml

BASE = r"E:\office monitor ai\reid\TransReID_official"
CHECKPOINT = r"E:\office monitor ai\models\vit_transreid_msmt.pth"
CONFIG = os.path.join(BASE, "configs", "MSMT17", "vit_jpm.yml")

print("=" * 55)
print("TRANSREID CHECKPOINT VERIFICATION")
print("=" * 55)

# 1. Check checkpoint
print("\n1. CHECKPOINT")

print("Exists:", os.path.exists(CHECKPOINT))
print("Size:", round(os.path.getsize(CHECKPOINT) / (1024**2), 2), "MB")

state_dict = torch.load(
    CHECKPOINT,
    map_location="cpu",
    weights_only=True
)

print("Type:", type(state_dict))
print("Total parameter entries:", len(state_dict))

# 2. Inspect important parameter shapes
print("\n2. IMPORTANT WEIGHT SHAPES")

for key in [
    "base.cls_token",
    "base.pos_embed",
    "base.patch_embed.proj.weight",
    "base.blocks.0.attn.qkv.weight",
    "base.norm.weight"
]:
    if key in state_dict:
        print(key, ":", tuple(state_dict[key].shape))
    else:
        print(key, ": NOT FOUND")

# 3. Check config
print("\n3. MSMT17 CONFIG")

with open(CONFIG, "r") as f:
    config = yaml.safe_load(f)

model = config.get("MODEL", {})
test = config.get("TEST", {})

for key in [
    "NAME",
    "TRANSFORMER_TYPE",
    "STRIDE_SIZE",
    "JPM",
    "RE_ARRANGE",
    "SIZE_TEST",
    "PRETRAIN_PATH"
]:
    print(f"{key}: {model.get(key)}")

print("FEAT_NORM:", test.get("FEAT_NORM"))

print("\n4. VERIFICATION COMPLETE")
