"""Build version 1 (v1.html) from version 2, the main page (index.html).

Both versions show the same content: every page, row, logo, detail page, filter and copy
button lives once, in index.html. Version 1 keeps its own look: the words-in-a-header nav
(partials/v1-header.html), a neutral palette, and each section as a row with its name on
the left and its content on the right (v1.css, loaded after v2.css).

Run after any change to index.html:  uv run --with beautifulsoup4 python build-v1.py
"""
from pathlib import Path

from bs4 import BeautifulSoup, Tag

HERE = Path(__file__).parent


def classes(node: Tag) -> list[str]:
    return node.get("class") or []


def pair(soup: BeautifulSoup, label: list[Tag], extra: str = "") -> tuple[Tag, Tag]:
    box = soup.new_tag("div", attrs={"class": ("pair " + extra).strip()})
    left = soup.new_tag("div", attrs={"class": "pair-label"})
    right = soup.new_tag("div", attrs={"class": "pair-body"})
    for node in label:
        left.append(node)
    box.append(left)
    box.append(right)
    return box, right


def regroup(soup: BeautifulSoup, section: Tag) -> None:
    """Turn a stack of headings and content into [name | content] rows."""
    kids = [k.extract() for k in list(section.children)]
    body = None
    for k in kids:
        if not isinstance(k, Tag):
            if body is not None and str(k).strip():
                body.append(k)
            continue
        c = classes(k)
        if "hero" in c:
            section.append(k)
            body = None
        elif "page-head" in c:
            title = k.find(class_="title").extract()
            box, body = pair(soup, [title])
            for rest in [x.extract() for x in list(k.children)]:
                body.append(rest)
            section.append(box)
        elif k.name in ("h1", "h2") and ("title" in c or "section" in c):
            box, body = pair(soup, [k])
            section.append(box)
        elif "back" in c:
            box, body = pair(soup, [k], "head")
            section.append(box)
        elif "segue" in c:
            box, right = pair(soup, [], "closing")
            right.append(k)
            section.append(box)
            body = None
        elif "detail-links" in c:
            box, right = pair(soup, [], "links-row")
            right.append(k)
            section.append(box)
            body = None
        else:
            if body is None:
                box, body = pair(soup, [])
                section.append(box)
            body.append(k)


def main() -> None:
    soup = BeautifulSoup((HERE / "index.html").read_text(), "html.parser")

    # Version 1's stylesheet goes after the shared one.
    shared = soup.find("link", rel="stylesheet")
    shared.insert_after(soup.new_tag("link", rel="stylesheet", href="v1.css?v=3"))

    # The header with words replaces the icon rail.
    rail = soup.find("nav", class_="rail")
    header = BeautifulSoup((HERE / "partials/v1-header.html").read_text(), "html.parser")
    rail.replace_with(header)
    soup.body["class"] = "v1"

    for section in soup.find("main").find_all("section", class_="view", recursive=False):
        regroup(soup, section)

    note = "<!-- Version 1, generated from index.html by build-v1.py. Edit index.html, then rebuild. -->\n"
    html = str(soup)
    html = "<!doctype html>\n" + note + html[html.index("<html"):]
    (HERE / "v1.html").write_text(html)
    print("v1.html built")


if __name__ == "__main__":
    main()
