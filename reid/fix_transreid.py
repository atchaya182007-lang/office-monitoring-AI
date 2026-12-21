from pathlib import Path

FILE = Path(
    r"reid\TransReID_official\model\backbones\vit_pytorch.py"
)

source = FILE.read_text(encoding="utf-8")

old = "from torch._six import container_abcs"
new = "import collections.abc as container_abcs"

if old in source:
    source = source.replace(old, new)
    FILE.write_text(source, encoding="utf-8")
    print("SUCCESS: torch._six import replaced.")
elif new in source:
    print("Already fixed.")
else:
    print("Expected import not found. No changes made.")
