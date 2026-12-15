# Profile pictures

Drop two files here (any of .jpg .jpeg .png .webp):

| File | Where it shows | Best size |
|---|---|---|
| `avatar.jpg` | Round photo on the home profile card, the top bar of the hero screen, and the About page | square, at least 600 × 600 |
| `cover.jpg`  | Wide banner on the home profile card | wide, about 1800 × 600 |

Push, and the "Sync uploaded photos" action links them in `data/profile.json` automatically.
Working locally? Run `python scripts/sync_photos.py`.

Until a file is here, the site shows your initials and a teal gradient cover instead.
To nudge the crop of the cover, set `cover_position` in `data/profile.json` (e.g. `"center 30%"`).
