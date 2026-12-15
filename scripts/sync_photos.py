"""Sync the photo folders into the site's data files, so uploading a picture is all it takes.

  assets/img/gallery/            photos for the Gallery page (and the home photo strip)
  assets/img/gallery/<Album>/    put photos in a sub-folder to file them under that album
  assets/img/profile/avatar.*    your profile picture (home profile card, top bar, About page)
  assets/img/profile/cover.*     the wide cover banner on the home profile card

What it does:
  - adds every new photo to data/gallery.json (caption from the file name, album from the folder)
  - removes gallery entries whose file was deleted
  - points profile.avatar / profile.cover in data/profile.json at the files in assets/img/profile/
Existing entries are never rewritten, so captions you edit by hand are kept.

Run locally with:  python scripts/sync_photos.py
It also runs automatically on GitHub after every push that touches those folders.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GALLERY_DIR = ROOT / "assets" / "img" / "gallery"
PROFILE_DIR = ROOT / "assets" / "img" / "profile"
GALLERY_JSON = ROOT / "data" / "gallery.json"
PROFILE_JSON = ROOT / "data" / "profile.json"
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def nice(text: str) -> str:
    """'goa-beach_sunset-2024' -> 'Goa beach sunset 2024'"""
    words = re.sub(r"[-_]+", " ", text).strip()
    return words[:1].upper() + words[1:] if words else ""


def load(path: Path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def save(path: Path, data) -> None:
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def sync_gallery() -> bool:
    entries = load(GALLERY_JSON, [])
    files = sorted(p for p in GALLERY_DIR.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXT)
    on_disk = {rel(p) for p in files}

    # drop entries whose local file is gone (external URLs are left alone)
    kept = [e for e in entries if not str(e.get("src", "")).startswith("assets/") or e["src"] in on_disk]
    known = {e.get("src") for e in kept}

    added = []
    for p in files:
        src = rel(p)
        if src in known:
            continue
        album = nice(p.parent.name) if p.parent != GALLERY_DIR else "Photos"
        year = re.search(r"(19|20)\d{2}", p.stem)
        added.append({
            "src": src,
            "caption": nice(p.stem),
            "album": album,
            "location": "",
            "date": year.group(0) if year else "",
            "featured": False,
        })

    removed = len(entries) - len(kept)
    if added or removed:
        save(GALLERY_JSON, kept + added)
    print(f"Gallery: {len(added)} added, {removed} removed, {len(kept) + len(added)} total.")
    return bool(added or removed)


def find(stem: str):
    hits = sorted(p for p in PROFILE_DIR.glob(f"{stem}.*") if p.suffix.lower() in IMAGE_EXT)
    return rel(hits[0]) if hits else ""


def sync_profile() -> bool:
    profile = load(PROFILE_JSON, {})
    changed = False
    for key in ("avatar", "cover"):
        current = str(profile.get(key) or "")
        found = find(key)
        if found and current != found and not current.startswith("http"):
            profile[key] = found
            changed = True
        elif current.startswith("assets/") and not (ROOT / current).exists():
            profile[key] = found  # file was deleted: fall back to whatever is there now (or nothing)
            changed = True
        print(f"Profile {key}: {profile.get(key) or '(none - add assets/img/profile/' + key + '.jpg)'}")
    if changed:
        save(PROFILE_JSON, profile)
    return changed


if __name__ == "__main__":
    GALLERY_DIR.mkdir(parents=True, exist_ok=True)
    PROFILE_DIR.mkdir(parents=True, exist_ok=True)
    g = sync_gallery()
    p = sync_profile()
    print("Data files updated." if (g or p) else "Everything already in sync.")
