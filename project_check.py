
import os

BASE = r"E:\office monitor ai"

folders = [
    "src/detection",
    "src/tracking",
    "src/reid",
    "src/activity",
    "backend",
    "scripts",
    "configs"
]

print("=== AI MODULE FILE INSPECTION ===")

for folder in folders:
    path = os.path.join(BASE, folder)

    print(f"\n[{folder}]")

    if not os.path.exists(path):
        print("Folder not found")
        continue

    files_found = False

    for root, dirs, files in os.walk(path):
        dirs[:] = [
            d for d in dirs
            if d not in [".venv", "__pycache__"]
        ]

        for file in files:
            files_found = True
            print(os.path.relpath(
                os.path.join(root, file), BASE
            ))

    if not files_found:
        print("No files yet")
