
import os
from pathlib import Path

# Automatically inspect the folder opened in VS Code
ROOT = Path.cwd()

SKIP_DIRS = {
    ".git", ".venv", "venv", "__pycache__",
    "node_modules", ".idea"
}

CHECKPOINT_EXTENSIONS = {
    ".pth", ".pt", ".ckpt", ".bin"
}

CONFIG_EXTENSIONS = {
    ".yml", ".yaml", ".json"
}

IMPORTANT_KEYWORDS = [
    "transreid", "reid", "embedding",
    "identity", "track", "crop",
    "bytetrack", "yolo", "mediapipe",
    "similarity", "checkpoint"
]

print("=" * 65)
print("OFFICE MONITORING AI - PROJECT AUDIT")
print("=" * 65)
print("Project root:", ROOT)

all_files = []

for current, dirs, files in os.walk(ROOT):
    dirs[:] = [
        d for d in dirs if d not in SKIP_DIRS
    ]

    for filename in files:
        path = Path(current) / filename
        all_files.append(path)

print("\nTOTAL FILES:", len(all_files))

# 1. Project structure
print("\n" + "=" * 65)
print("1. IMPORTANT PROJECT FILES")
print("=" * 65)

for path in all_files:
    relative = path.relative_to(ROOT)
    text = str(relative).lower()

    if any(k in text for k in IMPORTANT_KEYWORDS):
        print(relative)

# 2. Model checkpoints
print("\n" + "=" * 65)
print("2. MODEL CHECKPOINTS")
print("=" * 65)

checkpoints = [
    p for p in all_files
    if p.suffix.lower() in CHECKPOINT_EXTENSIONS
]

if checkpoints:
    for p in checkpoints:
        size_mb = p.stat().st_size / (1024 * 1024)
        print(f"{p.relative_to(ROOT)} | {size_mb:.2f} MB")
else:
    print("NO CHECKPOINT FILES FOUND")

# 3. TransReID configuration
print("\n" + "=" * 65)
print("3. TRANSREID CONFIGURATION")
print("=" * 65)

configs = [
    p for p in all_files
    if p.suffix.lower() in CONFIG_EXTENSIONS
    and any(k in str(p).lower()
            for k in ["transreid", "reid", "msmt17"])
]

for p in configs:
    print(p.relative_to(ROOT))

if not configs:
    print("No matching configuration files found")

# 4. Person crops
print("\n" + "=" * 65)
print("4. PERSON CROPS / IMAGE DATA")
print("=" * 65)

image_extensions = {
    ".jpg", ".jpeg", ".png", ".bmp"
}

images = [
    p for p in all_files
    if p.suffix.lower() in image_extensions
]

print("Total image files:", len(images))

for p in images[:20]:
    print(p.relative_to(ROOT))

# 5. Existing embedding files
print("\n" + "=" * 65)
print("5. EMBEDDING / SIMILARITY FILES")
print("=" * 65)

embedding_files = [
    p for p in all_files
    if any(k in p.name.lower()
           for k in ["embedding", "feature", "similarity"])
]

for p in embedding_files:
    print(p.relative_to(ROOT))

if not embedding_files:
    print("No named embedding files found")

# 6. Notebook and requirements
print("\n" + "=" * 65)
print("6. NOTEBOOKS AND DEPENDENCIES")
print("=" * 65)

for p in all_files:
    if p.suffix.lower() in {".ipynb", ".txt"}:
        if p.name.lower() in {
            "requirements.txt"
        } or p.suffix.lower() == ".ipynb":
            print(p.relative_to(ROOT))

# 7. Important directories
print("\n" + "=" * 65)
print("7. MAIN DIRECTORIES")
print("=" * 65)

for name in [
    "dataset",
    "models",
    "outputs",
    "identity_registry",
    "reid",
    "reid/TransReID"
]:
    p = ROOT / name
    print(f"{name}: {'EXISTS' if p.exists() else 'MISSING'}")

print("\n" + "=" * 65)
print("AUDIT COMPLETED")
print("=" * 65)
