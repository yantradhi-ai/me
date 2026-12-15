# Pradipta Pentha Behera — Portfolio

A four-page static site for **GitHub Pages**. Plain HTML, CSS and JavaScript: no framework, no build step.
Every piece of content lives in `data/*.json`, so you update the site through forms, never by editing code.

| Page | File | What's on it |
|---|---|---|
| Home | `index.html` | Animated AI stack hero, project cards with live visuals, latest writing, recognition, photo strip |
| Writing | `articles.html` | All your LinkedIn / Medium / Oracle Blogs / other articles, with platform filters and search |
| Gallery | `gallery.html` | Trip and event photos in albums, full-screen viewer (arrow keys and swipe) |
| About | `about.html` | Full story, experience, education, publications, awards, certifications, skills, side quests |
| 404 | `404.html` | Shown by GitHub Pages for broken links |

```
assets/css/style.css     design system (one file)
assets/js/core.js        engine: helpers, animated hero stack, canvas visuals
assets/js/site.js        renders each page from the JSON files
assets/img/              favicon, link-preview image, gallery photos
data/                    ← ALL content
  profile.json           name, headline, bio, key numbers, side quests, links
  projects.json          work cards (category picks the card animation)
  articles.json          links to your articles
  gallery.json           photos
  awards.json            awards and recognition
  experience.json  education.json  publications.json  skills.json  certifications.json
.pages.yml               admin forms (Pages CMS)
.github/                 "Add project" + "Add article" issue forms and the action that processes them
scripts/add_entry.py     used by that action
```

## Photos: just upload them

| Folder | What goes there |
|---|---|
| `assets/img/profile/` | `avatar.jpg` (your profile photo) and `cover.jpg` (wide banner) for the home profile card |
| `assets/img/gallery/` | Gallery photos. A sub-folder becomes an album, e.g. `gallery/Trips/goa-2024.jpg` |

Upload on GitHub (**Add file → Upload files**) and push. The **Sync uploaded photos** action
(`.github/workflows/sync-photos.yml`) adds them to `data/gallery.json` / `data/profile.json` within a minute.
Working locally, run `python scripts/sync_photos.py`. Each folder has a README with sizes and tips.

## 1. Put it online (5 minutes)

1. Create a **public** GitHub repo named `PradiptaBehera8558.github.io`
   (the site will live at `https://PradiptaBehera8558.github.io`).
2. Push this folder:
   ```bash
   cd portfolio
   git init
   git add .
   git commit -m "Launch portfolio"
   git branch -M main
   git remote add origin https://github.com/PradiptaBehera8558/PradiptaBehera8558.github.io.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**.
4. Also go to **Settings → Actions → General → Workflow permissions → Read and write permissions → Save**
   (needed for the issue forms).

## 2. Replace the samples first

Entries marked with a yellow **"Sample: replace me"** badge are placeholders:

- **Articles:** 3 samples. Add your real articles and delete the samples.
- **Gallery:** 8 placeholder photos. Upload your own and delete the samples
  (also delete the files in `assets/img/gallery/` named `trip-*`, `event-*`, `team-*`).
- **Awards:** 2 samples.
- **Profile:** add your email (it's a placeholder, so the Email button is hidden), photo, résumé and Medium URL.

Tip: when you add your first real article or project through the issue forms, the samples in that file are removed automatically.

## 3. Updating content: three ways

### A. Admin panel (recommended)
Go to **https://app.pagescms.org**, sign in with GitHub and open this repo. The sidebar shows:
**Projects, Articles, Gallery, Awards, Experience, Publications, Education, Skills, Certifications, Profile**.
Fill in the form and press **Save**. The site updates in about a minute.

- **Add an article:** Articles → Add → paste the LinkedIn / Medium / Oracle blog URL, pick the platform, add a date.
- **Add photos:** Gallery → Add → upload the photo, give it an album name (e.g. "Ladakh 2026", "Oracle events").
  Albums become filter buttons automatically. Tick "Show on the home page" for your best shots.
- **Add an award:** Awards → Add.

### B. Issue forms (everything stays inside GitHub, works from the GitHub mobile app)
**Issues → New issue →** "Add a project to the site" or "Add an article to the site". Fill in and submit.
An action adds it, commits, rebuilds the site and closes the issue. Only your own issues are processed.

### C. Edit JSON directly
Open a file in `data/` on github.com → ✏️ → edit → commit.

## 4. Preview on your laptop

The pages load JSON with `fetch`, so open them through a local server rather than double-clicking:

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Reference

**Project card animations** are chosen from the category:

| Category | Animation |
|---|---|
| RAG | vector cloud with retrieval clusters |
| Agents, LLM Evaluation | pipeline graph with a travelling signal |
| Document AI | page scanned into JSON fields |
| Research | federated learning rounds |
| HPC, Cloud | cluster cores being allocated |
| LLMs | attention heat map |
| Classical ML | decision boundary |

To force a different one for a project, add `"visual": "cloud" | "flow" | "doc" | "fed" | "grid" | "tokens" | "scatter"` to it in `projects.json`.

**Photos:** keep each under ~500 KB (export at 1600 px on the long side) so the gallery stays fast.

**Custom domain (optional):** Settings → Pages → Custom domain, then add a CNAME record pointing to `PradiptaBehera8558.github.io`.

**Motion:** animations pause off-screen and switch to still frames for visitors who turn on "reduce motion".
