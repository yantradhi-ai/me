# Gallery photos

Drop photos here (.jpg .jpeg .png .webp .gif .avif). Each one appears on the Gallery page.

- **Albums:** put photos in a sub-folder, e.g. `Trips/goa-beach-2024.jpg` -> album "Trips".
  Photos directly in this folder go to the album "Photos".
- **Caption:** taken from the file name (`goa-beach-2024.jpg` -> "Goa beach 2024"); a year in the name becomes the date.
  Edit captions, location or "featured" (show on home page) later in `data/gallery.json` or the admin panel.
- **Delete** a file and its entry is removed too.

Push, and the "Sync uploaded photos" action updates `data/gallery.json` automatically.
Working locally? Run `python scripts/sync_photos.py`.

The files named `trip-*`, `event-*`, `team-*` are placeholders: delete them once you have real photos.
