# Builds module-standalone.html: the whole of Module 7 in ONE self-contained file (slide pictures embedded as JPEG
# data URIs, teacher notes under each slide), so it opens anywhere, including when sent as a single file.
#   python3 build-standalone.py        (after build-module.mjs and every lesson's shoot)
import base64, html, io, json, os, re
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "module.html"), encoding="utf-8").read()

def thumb(path):
    im = Image.open(path).convert("RGB")
    im.thumbnail((1280, 720))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=72, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()

def notes(lesson, slide_id):
    p = os.path.join(HERE, lesson, "project", "slides", slide_id + ".html")
    if not os.path.exists(p):
        return ""
    m = re.search(r"<aside>([\s\S]*?)</aside>", open(p, encoding="utf-8").read())
    return m.group(1).strip() if m else ""

def figure(m):
    shot = m.group(1)                      # lesson-01/shots/01-cover.png
    lesson = shot.split("/")[0]
    slide_id = re.sub(r"^\d+-", "", os.path.basename(shot))[:-4]
    n = notes(lesson, slide_id)
    note_html = f'<details><summary>Teacher notes</summary><pre>{html.escape(n)}</pre></details>' if n else ""
    return f'<figure><img src="{thumb(os.path.join(HERE, shot))}" alt="{html.escape(m.group(2))}">{note_html}</figure>'

out = re.sub(r'<a href="([^"]+\.png)" target="_blank"><img loading="lazy" src="[^"]+" alt="([^"]*)"></a>', figure, src)
out = re.sub(r' · <a href="lesson-\d+/index\.html">open with teacher notes</a>', " · teacher notes under each slide", out)
out = out.replace(".grid img{width:100%;display:block;border-radius:6px}",
  ".grid figure{margin:0}.grid img{width:100%;display:block;border-radius:6px;box-shadow:0 0 0 1px #E2D6C2,0 2px 8px rgba(27,35,64,.08)}"
  "details{margin-top:4px;font-size:13px;color:var(--body)}summary{cursor:pointer;color:var(--coral);font-weight:600}"
  "pre{white-space:pre-wrap;font-family:inherit;font-size:13px;line-height:1.45;margin:6px 0 0}")
out = out.replace("minmax(260px,1fr)", "minmax(420px,1fr)")
dst = os.path.join(HERE, "module-standalone.html")
open(dst, "w", encoding="utf-8").write(out)
print(dst, round(os.path.getsize(dst) / 1e6, 1), "MB", out.count("data:image/jpeg"), "slides")
