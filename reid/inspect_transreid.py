import os

BASE = r"E:\office monitor ai\reid\TransReID_official"

files = [
    os.path.join(BASE, "configs", "MSMT17", "vit_jpm.yml"),
    os.path.join(BASE, "model", "make_model.py"),
    os.path.join(BASE, "config", "defaults.py"),
]

for path in files:
    print("\n" + "=" * 70)
    print("FILE:", path)
    print("=" * 70)

    if not os.path.exists(path):
        print("FILE NOT FOUND")
        continue

    with open(path, "r", encoding="utf-8") as f:
        lines = f.readlines()

    if path.endswith(".yml"):
        for i, line in enumerate(lines, 1):
            print(f"{i:03}: {line.rstrip()}")

    else:
        keywords = [
            "class",
            "def __init__",
            "def forward",
            "def build_transformer",
            "def make_model",
            "PRETRAIN_PATH",
            "SIZE_TEST",
            "JPM",
            "load_param"
        ]

        for i, line in enumerate(lines, 1):
            if any(word in line for word in keywords):
                start = max(0, i - 3)
                end = min(len(lines), i + 5)

                print(f"\n--- Lines {start+1}-{end} ---")
                for j in range(start, end):
                    print(f"{j+1:03}: {lines[j].rstrip()}")

