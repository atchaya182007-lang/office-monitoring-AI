
import os
import zipfile

source = r"E:\office monitor ai"
destination = r"E:\office monitor ai_full.zip"

exclude = {
    ".venv",
    ".git",
    "__pycache__",
    "node_modules"
}

count = 0

with zipfile.ZipFile(destination, "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(source):
        dirs[:] = [d for d in dirs if d not in exclude]

        for filename in files:
            full_path = os.path.join(root, filename)

            if os.path.abspath(full_path) == os.path.abspath(destination):
                continue

            relative_path = os.path.relpath(full_path, source)
            z.write(full_path, relative_path)
            count += 1

print("Clean ZIP created successfully!")
print("Total files:", count)
print("ZIP location:", destination)
print("ZIP size:", round(os.path.getsize(destination) / (1024 * 1024), 2), "MB")