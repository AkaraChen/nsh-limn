#!/usr/bin/env python3
"""Builds the spike report (index.html) from template.html, embedding the raw
outputs in ../results and copying the screenshots in ../shots."""
import html, pathlib, re, shutil
here = pathlib.Path(__file__).parent
res = here.parent / "results"
t = (here / "template.html").read_text()
t = re.sub(r"\{\{raw:([\w.-]+)\}\}", lambda m: "<pre>" + html.escape((res / m.group(1)).read_text().rstrip()) + "</pre>", t)
(here / "index.html").write_text(t)
(here / "shots").mkdir(exist_ok=True)
for p in (here.parent / "shots").glob("*.png"):
    shutil.copy(p, here / "shots" / p.name)
print("wrote", here / "index.html")
