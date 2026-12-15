"""Turn a GitHub Issue Form into a new entry in data/projects.json or data/articles.json.

Used by .github/workflows/add-entry.yml. Inputs come from environment variables:
  ISSUE_BODY   the issue body, formatted by GitHub as "### Label\\n\\nvalue" blocks
  ISSUE_TITLE  used to tell a project form from an article form
"""

import json
import os
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
NO_RESPONSE = "_No response_"


def parse_issue_body(body: str) -> dict:
    sections = {}
    for block in re.split(r"^###\s+", body, flags=re.MULTILINE):
        if not block.strip():
            continue
        label, _, value = block.partition("\n")
        value = value.strip()
        sections[label.strip().lower()] = "" if value == NO_RESPONSE else value
    return sections


def split_list(text: str) -> list:
    return [t.strip() for t in text.split(",") if t.strip()]


def build_project(s: dict) -> dict:
    highlights = [re.sub(r"^[-*•]\s*", "", line).strip() for line in s.get("highlights", "").splitlines() if line.strip()]
    return {
        "title": s.get("title", "").strip(),
        "category": s.get("category") or "Other",
        "status": s.get("status") or "In progress",
        "year": s.get("year", ""),
        "featured": bool(re.search(r"-\s*\[x\]\s*featured", s.get("options", ""), re.IGNORECASE)),
        "summary": s.get("summary", ""),
        "highlights": highlights,
        "tech": split_list(s.get("tech stack", "")),
        "link": s.get("live / demo url", ""),
        "repo": s.get("code repository url", ""),
    }


def build_article(s: dict) -> dict:
    return {
        "title": s.get("title", "").strip(),
        "platform": s.get("platform") or "Other",
        "date": s.get("published on", ""),
        "summary": s.get("summary", ""),
        "url": s.get("article url", "").strip(),
        "tags": split_list(s.get("tags", "")),
    }


def main() -> int:
    title = os.environ.get("ISSUE_TITLE", "")
    sections = parse_issue_body(os.environ.get("ISSUE_BODY", ""))
    if title.lower().startswith("add article"):
        target, entry = DATA / "articles.json", build_article(sections)
        if not entry["url"].startswith(("http://", "https://")):
            print("Article URL must start with http:// or https://; nothing added.")
            return 1
    else:
        target, entry = DATA / "projects.json", build_project(sections)

    if not entry["title"]:
        print("No title found in the issue body; nothing added.")
        return 1

    items = json.loads(target.read_text(encoding="utf-8")) if target.exists() else []
    items = [i for i in items if not i.get("sample")]  # first real entry clears the samples
    if any(i.get("title", "").lower() == entry["title"].lower() for i in items):
        print(f"An entry titled {entry['title']!r} already exists; skipping.")
        return 0

    items.insert(0, entry)
    target.write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Added to {target.name}: {entry['title']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
