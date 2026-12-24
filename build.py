"""Puts the fonts into src/widget.html and writes index.html."""
from pathlib import Path

root = Path(__file__).parent
page = (root / "src/widget.html").read_text(encoding="utf-8")
fonts = (root / "src/fonts.css").read_text(encoding="utf-8").strip()
(root / "index.html").write_text(page.replace("/*FONTS*/", fonts), encoding="utf-8", newline="\n")
