"""Check the published navigation against the actual Jekyll output."""

import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = []
        self.ids = set()
        self.section = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("header", "footer"):
            self.section = tag
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.links.append((self.section, attrs["href"]))

    def handle_endtag(self, tag):
        if tag == self.section:
            self.section = None


def output(root, url):
    path = root / url.lstrip("/")
    if url.endswith("/"):
        path /= "index.html"
    assert path.is_file(), f"Missing page: {url}"
    return path


def check(root):
    home = Page(output(root, "/"))
    assert {"motivation", "overview", "publications-and-presentations",
            "next-steps", "benchmarks"} <= home.ids, "Missing original homepage sections"
    benchmarks = Page(output(root, "/benchmarks/"))
    pages = [home, benchmarks, Page(output(root, "/getting-started.html"))]
    pages.extend(Page(path) for path in (root / "Pages").rglob("*.html"))
    for page in pages:
        assert ("footer", "https://www.ruyiai.org/") in page.links
        assert ("header", "https://www.ruyiai.org/") not in page.links
        for section, href in page.links:
            url = urlsplit(href)
            if not url.netloc and url.path.startswith("/"):
                output(root, url.path)
                if url.path == "/" and url.fragment:
                    assert url.fragment in home.ids, href
            if href.startswith("#"):
                assert url.fragment in page.ids, f"Missing anchor: {href}"
            if section and not url.netloc:
                assert not url.path.endswith(".md"), href

    runs = list((root / "benchmarks").glob("*/*/index.html"))
    assert runs, "Missing benchmark results"
    for run in runs:
        url = f"/{run.parent.relative_to(root)}/"
        assert (None, url) in benchmarks.links, f"Unreachable benchmark run: {url}"
        reports = [href for section, href in Page(run).links if href.startswith(url)]
        assert reports, f"Missing report links in {url}"
        for href in reports:
            output(root, href)

    index = json.loads((root / "search.json").read_text())
    urls = {item["url"] for item in index}
    assert any("COMPASS" in item["text"] and item["url"] == "/#publications-and-presentations"
               for item in index), "Publication search should open the original section"
    assert {"/Pages/Documentation/FrameworkOverview.html", "/Pages/Documentation/CAAS.html",
            "/Pages/ContributorGuide.html", "/benchmarks/"} <= urls
    for url in urls:
        output(root, urlsplit(url).path)
    print(f"Checked {len(pages)} pages and {len(urls)} search destinations.")


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "_site"))
