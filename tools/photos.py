"""Prepare photos for the site.

Run this from the website folder after adding photos to a page:

    python tools/photos.py

For every <img src="assets/..."> in the site's .html files it:
  * makes a lighter copy (longest side 1800px) under assets/sm/ for the page to show,
  * points the page at that copy and keeps the original in data-full,
    so the photo viewer can load the full-size file when you open a photo,
  * adds width, height and --ar (aspect ratio) so pages don't jump while photos load.

Photos in a folder listed in FULL_SIZE_DIRS get no copy: the page shows the
original file directly (except on the pages in ALWAYS_SMALL_PAGES).

It is safe to run again: copies that already exist are reused.
Needs Pillow:  pip install Pillow
"""
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SM_DIR = "assets/sm/"
LONG_EDGE = 1800
QUALITY = 80
SKIP = {"assets/logo.png", "assets/logo_hover.png"}
# Folders whose photos are shown at full size, with no lighter copy.
FULL_SIZE_DIRS = ("assets/china2026/",)
# Except on these pages, which show many photos at once and need the lighter copies.
ALWAYS_SMALL_PAGES = {"pics.html"}

IMG_RE = re.compile(r"<img\b[^>]*>", re.S)


def get_attr(tag, name):
    m = re.search(r"\s" + re.escape(name) + r'="([^"]*)"', tag)
    return m.group(1) if m else None


def set_attr(tag, name, value):
    if get_attr(tag, name) is not None:
        return re.sub(r"(\s" + re.escape(name) + r')="[^"]*"', lambda m: f'{m.group(1)}="{value}"', tag, count=1)
    return re.sub(r"\s*/?>$", lambda m: f' {name}="{value}"' + m.group(0).lstrip(), tag, count=1)


def set_style_var(tag, var, value):
    style = get_attr(tag, "style") or ""
    parts = [p.strip() for p in style.split(";") if p.strip() and not p.strip().startswith(var + ":")]
    parts.insert(0, f"{var}:{value}")
    return set_attr(tag, "style", "; ".join(parts))


def remove_attr(tag, name):
    return re.sub(r"\s" + re.escape(name) + r'="[^"]*"', "", tag, count=1)


def make_small(full: Path, small: Path):
    if small.exists() and small.stat().st_mtime >= full.stat().st_mtime:
        with Image.open(small) as im:
            return im.size
    with Image.open(full) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGB")
        im.thumbnail((LONG_EDGE, LONG_EDGE), Image.LANCZOS)
        small.parent.mkdir(parents=True, exist_ok=True)
        im.save(small, "WEBP", quality=QUALITY, method=5)
        print("  made", small.relative_to(ROOT).as_posix())
        return im.size


def full_size(path: Path):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im)
        return im.size


def process_tag(tag, problems, always_small=False):
    src = get_attr(tag, "src")
    if not src or not src.startswith("assets/") or src in SKIP or get_attr(tag, "data-keep") is not None:
        return tag

    full_rel = get_attr(tag, "data-full") if src.startswith(SM_DIR) else src
    if not full_rel:
        return tag
    full = ROOT / full_rel
    if not full.is_file():
        problems.append(full_rel)
        return tag

    w, h = full_size(full)
    if full_rel.startswith(FULL_SIZE_DIRS) and not always_small:
        tag = set_attr(tag, "src", full_rel)
        tag = remove_attr(tag, "data-full")
    elif max(w, h) > LONG_EDGE * 1.15:
        small_rel = SM_DIR + str(Path(full_rel[len("assets/"):]).with_suffix(".webp").as_posix())
        w, h = make_small(full, ROOT / small_rel)
        tag = set_attr(tag, "src", small_rel)
        tag = set_attr(tag, "data-full", full_rel)
    else:
        tag = set_attr(tag, "src", full_rel)

    tag = set_attr(tag, "width", str(w))
    tag = set_attr(tag, "height", str(h))
    tag = set_style_var(tag, "--ar", f"{w / h:.4f}")
    return tag


def main():
    pages = sorted(ROOT.glob("*.html"))
    problems = []
    for page in pages:
        html = page.read_text(encoding="utf-8")
        # leave <!-- comments --> alone so example markup isn't touched
        parts = re.split(r"(<!--.*?-->)", html, flags=re.S)
        new = "".join(
            p if p.startswith("<!--") else IMG_RE.sub(lambda m: process_tag(m.group(0), problems, page.name in ALWAYS_SMALL_PAGES), p)
            for p in parts
        )
        if new != html:
            with open(page, "w", encoding="utf-8", newline="\n") as f:
                f.write(new)
            print("updated", page.name)
    if problems:
        print("\nThese photos are referenced but missing:")
        for p in sorted(set(problems)):
            print("  ", p)
        sys.exit(1)


if __name__ == "__main__":
    main()
