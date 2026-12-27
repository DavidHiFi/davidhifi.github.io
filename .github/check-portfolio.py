"""Check the static portfolio before publishing. Requires only Python 3."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Portfolio(HTMLParser):
    def __init__(self):
        super().__init__()
        self.projects = []
        self.section = None
        self.project = None
        self.preview = None
        self.ids = set()
        self.targets = set()
        self.errors = []

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        classes = attr.get("class", "").split()
        if "id" in attr:
            if attr["id"] in self.ids:
                self.errors.append(f"Duplicate id: {attr['id']}")
            self.ids.add(attr["id"])
        href = attr.get("href", "")
        if href.startswith("#"):
            self.targets.add(href[1:])

        if tag == "section":
            self.section = attr.get("id")
        if "card" in classes or "feature" in classes:
            self.project = attr.get("id", "")
            if not self.project:
                self.errors.append("Missing project id")
            self.projects.append(self.project)
            self.images = 0
            self.links = set()
            self.repo = None
        if self.project is None:
            return
        if "data-repo" in attr:
            self.repo = attr["data-repo"]
        if tag == "a":
            if href.startswith("https://github.com/DavidHiFi/"):
                self.links.add(urlsplit(href).path.split("/")[2].lower())
            if "preview" in classes:
                self.preview = href
        if tag == "img" and self.preview is not None:
            self.images += 1
            if not attr.get("alt", "").strip() or not all(
                attr.get(k, "").isdigit() and int(attr[k]) > 0 for k in ("width", "height")
            ):
                self.errors.append(f"{self.project}: missing picture description or size")
            src = attr.get("src", "")
            if src != self.preview:
                self.errors.append(f"{self.project}: enlarged preview does not match the picture")
            files = [src]
            for candidate in attr.get("srcset", "").split(","):
                if candidate.strip():
                    files.append(candidate.split()[0])
            for name in files:
                file = ROOT / name
                if not name.startswith("img/") or not file.is_file() or not file.stat().st_size:
                    self.errors.append(f"{self.project}: missing picture {name!r}")

    def handle_endtag(self, tag):
        if tag == "a":
            self.preview = None
        if self.project is None or tag not in ("article", "section"):
            return
        if self.images != 1:
            self.errors.append(f"{self.project}: expected one preview, found {self.images}")
        if self.section != "earlier" and not self.repo:
            self.errors.append(f"{self.project}: missing update source")
        if not self.links or (self.repo and self.repo.lower() not in self.links):
            self.errors.append(f"{self.project}: check the GitHub link and update source")
        self.project = None


if __name__ == "__main__":
    page = Portfolio()
    page.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    page.close()
    for target in sorted(page.targets - page.ids):
        page.errors.append(f"Missing destination: #{target}")
    if not page.projects or page.project is not None:
        page.errors.append("No complete project list found")
    if page.errors:
        raise SystemExit("\n".join(page.errors))
    print(f"{len(page.projects)} projects with pictures and GitHub links. All section links match.")
