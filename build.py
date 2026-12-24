"""Builds index.html (the widget) and states.html (every state, with sample numbers)."""
from pathlib import Path

root = Path(__file__).parent
src = {p.name: p.read_text(encoding="utf-8").strip() for p in (root / "src").iterdir()}


def page(title, css, body, js):
    styles = "\n".join(src[c] for c in ["fonts.css", *css])
    script = "\n\n".join(src[j] for j in js)
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>{title}</title>
{'<meta name="claude:search" content="A small desktop widget styled as a black pocket LCD game. Sideways block meters show how much of four AI subscriptions is left, one color per AI, with a small dog beside the one with the most left. Shows every state, in main and compact sizes, with sample numbers.">' if 'states' in title else ''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
{styles}
</style></head><body{' class="app"' if 'states' not in title else ''}>
{body}
<script>
{{
{script}
}}
</script></body></html>
"""


app = page("AI limits", ["widget.css", "app.css"],
           '<div id="host"></div>\n<p id="floating" hidden>The widget is floating. Keep this window open. You can minimize it.</p>\n<div id="float"><button type="button">Keep on top</button></div>',
           ["render.js", "read.js", "app.js"])
states = page("AI limits: every state", ["states.css", "widget.css"],
              '<main>\n<h1>AI limits: pocket LCD</h1>\n<p>Sample numbers, shown at real size.</p>\n<div class="states" id="states"></div>\n</main>',
              ["render.js", "states.js"])
(root / "index.html").write_text(app, encoding="utf-8", newline="\n")
(root / "states.html").write_text(states, encoding="utf-8", newline="\n")
(root / "helper.mjs").write_text(src["helper.mjs"] + "\n", encoding="utf-8", newline="\n")
