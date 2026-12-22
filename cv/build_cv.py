#!/usr/bin/env python3
"""Build public/jiri-simecek-cv.pdf from cv/cv.json.

    python3 cv/build_cv.py            # or: task cv
    python3 cv/build_cv.py --scale 1.02 --out try.pdf

Edit the text in cv.json (inline <b> is allowed), then rebuild. Needs Chrome,
Chromium or Edge on this machine; the design uses the "Avenir Next" font of macOS.
Prints the page count: the CV should stay at exactly 2 pages.

A job in cv.json is either one role ("role", "company", ...) or one company with
several roles ("company", "span", "roles": [...]), drawn as a group.

Why the CSS looks the way it does (keep these when editing; they keep the PDF
readable for CV-parsing software):
  * letter-spacing stays at or below 0.09em, or extractors read "P R O F I L E".
  * Every block inside <main> is `position: relative`, inline tags are not, and
    text never has `opacity`: Chrome paints positioned elements in a later pass,
    which would pull a bold word out of its sentence in the PDF text.
  * Bullet marks are inline (text-indent trick), not `position: absolute`.
  * `font-variant-ligatures: none`, so "fi"/"fl" stay two letters.
  * Skills, education etc. are stacked rows, never columns side by side.
"""
import argparse
import json
import platform
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent

CSS = """
@page { size: A4; margin: 14mm 14mm 15mm;
  /* colour strip on the top edge of every page: three margin boxes that together span the sheet */
  @top-left-corner { content: ""; background: linear-gradient(var(--ink), var(--ink)) top / 100% 2.4mm no-repeat; }
  @top-center { content: ""; width: 100%; background: linear-gradient(90deg, var(--ink) 0 56.9%, var(--accent) 56.9% 92.7%, var(--soft) 92.7%) top / 100% 2.4mm no-repeat; }
  @top-right-corner { content: ""; background: linear-gradient(var(--soft), var(--soft)) top / 100% 2.4mm no-repeat; }
  @bottom-left { content: "NAME"; font: 500 7pt "Avenir Next", Arial, sans-serif; color: #8a8f98; }
  @bottom-right { content: counter(page) " / " counter(pages); font: 500 7pt "Avenir Next", Arial, sans-serif; color: #8a8f98; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { font-size: calc(8.6pt * SCALE); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
:root { --ink: #0f2f2b; --accent: #0e8a72; --mid: #1f5a50; --tint: #e6f4f0; --soft: #b7ddd3; }
body { font-family: "Avenir Next", "Segoe UI", Arial, sans-serif; font-size: 1rem; line-height: 1.45; color: #23262b; font-variant-ligatures: none; }
main *:not(b):not(em):not(i):not(strong):not(a):not(span):not(svg):not(path) { position: relative; }
a { color: inherit; text-decoration: none; }
ul { list-style: none; }
header { display: flex; align-items: center; gap: 2.6rem; padding: .9rem 0 .6rem; }
.photo { width: 11rem; height: 11rem; flex: none; margin-left: 1.1rem; }
.photo .clip { width: 100%; height: 100%; border-radius: 50%; overflow: hidden; background: linear-gradient(160deg, var(--tint), var(--soft)); }
.photo img { position: absolute; width: 150%; left: -25%; top: -3%; display: block; }
.photo::before { content: ""; position: absolute; inset: -.5rem; border: .15rem solid var(--accent); border-radius: 50%; }
.photo::after { content: ""; position: absolute; inset: -1.1rem; border: .1rem solid var(--ink); border-radius: 50%; clip-path: polygon(50% 50%, 100% 0, 100% 100%, 0 100%); }
.id { flex: 1; }
.id h1 { font-size: 3.1rem; font-weight: 400; letter-spacing: .04em; line-height: 1.1; color: var(--ink); }
.id h1 b { font-weight: 600; color: var(--accent); }
.id .title { margin-top: .6rem; font-size: .82rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--mid); }
.chips { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: .8rem; }
.chip { display: flex; align-items: center; gap: .45rem; background: var(--tint); border-radius: 1rem; padding: .28rem .85rem; font-size: .88rem; font-weight: 600; color: var(--ink); }
.chip svg { width: .95rem; height: .95rem; fill: var(--accent); flex: none; }
.contact { text-align: right; font-size: .9rem; line-height: 1.6; font-weight: 600; color: var(--ink); }

h2 { font-size: 1rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; margin: 2rem 0 .9rem; display: flex; align-items: center; gap: .8rem; color: var(--ink); break-after: avoid; }
h2::before { content: ""; width: .8rem; height: .8rem; border-radius: 50%; background: var(--accent); }
h2::after { content: ""; flex: 1; height: .08rem; background: var(--soft); }
.profile p { margin-bottom: .5rem; font-size: 1.04rem; }
.pillars { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 1.1rem; }
.pillar { border-radius: 1rem; padding: 1rem 1.1rem; background: var(--ink); color: #fff; break-inside: avoid; }
.pillar:nth-child(4n+2) { background: var(--accent); }
.pillar:nth-child(4n+3) { background: var(--tint); color: var(--ink); }
.pillar:nth-child(4n+4) { background: var(--mid); }
.pillar .value { font-size: 2.3rem; font-weight: 700; line-height: 1.05; letter-spacing: -.01em; }
.pillar h4 { font-size: 1rem; font-weight: 700; margin-bottom: .25rem; }
.pillar .value + h4 { margin-top: .15rem; margin-bottom: .45rem; }
.pillar p { font-size: .9rem; line-height: 1.4; }
.pillar .value ~ p { font-size: .8rem; line-height: 1.35; }

.timeline { border-left: .1rem solid var(--soft); margin-left: .5rem; padding-left: 2rem; }
.job { margin-bottom: 1.35rem; break-inside: avoid; }
.job::before { content: ""; position: absolute; left: -2.56rem; top: .2rem; width: 1.05rem; height: 1.05rem; border: .15rem solid var(--accent); border-radius: 50%; background: #fff; }
.job.current::before { background: var(--accent); }
.job-head { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; }
.role { font-weight: 700; font-size: 1.04rem; letter-spacing: .07em; text-transform: uppercase; color: var(--ink); }
.company { margin-left: .8rem; font-weight: 600; color: var(--accent); }
.company::before { content: "/ "; color: var(--soft); }
.dates { font-size: .9rem; font-weight: 600; color: var(--mid); white-space: nowrap; }
.summary { margin-top: .15rem; }
.stack { font-size: .87rem; color: #7c8088; font-weight: 600; margin-top: .1rem; }
.job ul { margin-top: .3rem; }
.job li { padding-left: 1.1rem; text-indent: -1.1rem; margin-bottom: .13rem; }
.job li::before { content: "\\2013"; display: inline-block; width: 1.1rem; text-indent: 0; color: var(--accent); font-weight: 700; }
.job li b, .summary b { color: var(--ink); }

/* one company, several roles: a header with the big dot, then the roles with small dots */
.group { margin-bottom: 1.35rem; }
.group-head { break-inside: avoid; break-after: avoid; margin-bottom: .9rem; }
.group-head::before { content: ""; position: absolute; left: -2.56rem; top: .2rem; width: 1.05rem; height: 1.05rem; border: .15rem solid var(--accent); border-radius: 50%; background: #fff; }
.group-head .role { color: var(--accent); }
.group-head .span { font-weight: 500; }
.group .job { margin-bottom: 1rem; margin-left: 1.3rem; }
.group .job:last-child { margin-bottom: 0; }
.group .job::before { left: -3.63rem; top: .42rem; width: .6rem; height: .6rem; border-width: .12rem; }
.group .job .role { font-size: .97rem; }

.lists h2 { margin-top: 1.5rem; }
.row { display: grid; grid-template-columns: 13.5rem 1fr; column-gap: 1rem; padding: .12rem 0; break-inside: avoid; }
.row h4 { font-size: .97rem; font-weight: 500; color: var(--accent); }
.row p { color: #4a4e55; font-size: .93rem; }
.row .when { color: var(--mid); font-weight: 600; margin-left: .6rem; }
.line { color: #4a4e55; font-size: .93rem; }
"""

ICONS = {
    "linkedin": '<svg viewBox="0 0 24 24"><path d="M20.4 2H3.6C2.7 2 2 2.7 2 3.6v16.8c0 .9.7 1.6 1.6 1.6h16.8c.9 0 1.6-.7 1.6-1.6V3.6c0-.9-.7-1.6-1.6-1.6zM8 19H5V9.5h3V19zM6.5 8.2a1.7 1.7 0 1 1 0-3.5 1.7 1.7 0 0 1 0 3.5zM19 19h-3v-4.6c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4V19h-3V9.5h2.800v1.300c.4-.8 1.400-1.500 2.800-1.500 3 0 3.600 2 3.600 4.500V19z"/></svg>',
    "github": '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>',
    "home": '<svg viewBox="0 0 24 24"><path d="M12 3 2 12h3v9h5v-6h4v6h5v-9h3z"/></svg>',
}


def name_html(name):
    parts = name.strip().rsplit(" ", 1)
    return f"{parts[0]} <b>{parts[1]}</b>" if len(parts) == 2 else f"<b>{name}</b>"


def linked(c):
    return f'<a href="{c["href"]}">{c["text"]}</a>' if c.get("href") else c["text"]


def role_html(j, company=True):
    lis = "".join(f"<li>{b}</li>" for b in j.get("bullets", []))
    stack = f'<div class="stack">{j["stack"]}</div>' if j.get("stack") else ""
    summary = f'<p class="summary">{j["summary"]}</p>' if j.get("summary") else ""
    comp = f'<span class="company">{j["company"]}</span>' if company else ""
    current = " current" if j.get("current") else ""
    return (f'<article class="job{current}"><div class="job-head"><div><span class="role">{j["role"]}</span>{comp}</div>'
            f'<div class="dates">{j["dates"]}</div></div>{summary}{stack}{f"<ul>{lis}</ul>" if lis else ""}</article>')


def group_html(g):
    span = f' <span class="span">· {g["span"]}</span>' if g.get("span") else ""
    summary = f'<p class="summary">{g["summary"]}</p>' if g.get("summary") else ""
    roles = "".join(role_html(r, company=False) for r in g["roles"])
    return (f'<section class="group"><div class="group-head"><div class="job-head"><div><span class="role">{g["company"]}</span></div>'
            f'<div class="dates">{g["dates"]}{span}</div></div>{summary}</div>{roles}</section>')


def rows_html(items):
    out = []
    for it in items:
        when = f' <span class="when">{it["dates"]}</span>' if it.get("dates") else ""
        out.append(f'<div class="row"><h4>{it["title"]}</h4><p>{it.get("text", "")}{when}</p></div>')
    return "".join(out)


def build_html(d, scale, photo):
    ph = f'<div class="photo"><div class="clip"><img src="{photo}" alt=""></div></div>' if photo else ""
    chips = "".join(f'<div class="chip">{ICONS.get(c.get("icon"), "")}{linked(c)}</div>' for c in d.get("chips", []))
    contact = "".join(f"<div>{linked(c)}</div>" for c in d.get("contact", []))
    # a box is a title + text, or a big number ("value") with a label and a small note under it
    pillars = "".join(
        f'<div class="pillar">{f"""<div class="value">{p["value"]}</div>""" if p.get("value") else ""}'
        f'<h4>{p["title"]}</h4><p>{p["text"]}</p></div>' for p in d.get("pillars", []))
    jobs = "".join(group_html(j) if j.get("roles") else role_html(j) for j in d["jobs"])
    body = f"""<header>{ph}<div class="id"><h1>{name_html(d["name"])}</h1><div class="title">{d["title"]}</div>
<div class="chips">{chips}</div></div><div class="contact">{contact}</div></header>
<h2>Profile</h2><div class="profile">{"".join(f"<p>{p}</p>" for p in d["profile"])}</div>
{f'<h2>{d.get("pillars_title", "What I do")}</h2><div class="pillars">{pillars}</div>' if pillars else ""}
<h2>Experience</h2><div class="timeline">{jobs}</div>
<div class="lists"><h2>{d.get("skills_title", "Skills")}</h2>{rows_html(d["skills"])}
<h2>Education</h2>{rows_html(d["education"])}
<h2>Languages</h2><p class="line">{d["languages"]}</p>
<h2>Interests</h2><p class="line">{d["interests"]}</p></div>"""
    css = CSS.replace("SCALE", str(scale)).replace("NAME", d["name"])
    return (f'<!DOCTYPE html><html lang="{d.get("lang", "en")}"><head><meta charset="utf-8"><title>{d["name"]} - CV</title>'
            f'<style>{css}</style></head><body><main>{body}</main></body></html>')


def find_browser():
    for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              "/Applications/Chromium.app/Contents/MacOS/Chromium",
              "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
              "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"):
        if Path(c).exists():
            return c
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome", "msedge"):
        if shutil.which(name):
            return shutil.which(name)
    sys.exit("No Chrome / Chromium / Edge found.")


def render_pdf(html_path, pdf_path):
    cmd = [find_browser(), "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
           f"--print-to-pdf={pdf_path}", Path(html_path).resolve().as_uri()]
    if platform.system() == "Linux":
        cmd.insert(1, "--no-sandbox")
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    if not Path(pdf_path).exists():
        sys.exit("The browser did not produce a PDF.")
    return len(re.findall(rb"/Type\s*/Page[^s]", Path(pdf_path).read_bytes()))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", default=str(HERE / "cv.json"))
    ap.add_argument("--photo", default=str(HERE / "portrait-cutout.png"), help="square cut-out portrait (png)")
    ap.add_argument("--scale", type=float, default=0.98, help="1.03 = all text and spacing 3%% bigger")
    ap.add_argument("--out", default=str(HERE.parent / "public" / "jiri-simecek-cv.pdf"))
    a = ap.parse_args()
    d = json.loads(Path(a.data).read_text(encoding="utf-8"))
    html = build_html(d, a.scale, Path(a.photo).resolve().as_uri())
    with tempfile.TemporaryDirectory() as tmp:
        hp = Path(tmp) / "cv.html"
        hp.write_text(html, encoding="utf-8")
        pages = render_pdf(hp, a.out)
    print(f"wrote {a.out}  |  scale={a.scale}  |  pages: {pages}")


if __name__ == "__main__":
    main()
