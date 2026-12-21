"""Rebuild the site's variable WOFF2 from Pretendard 1.3.9 (SIL OFL)."""

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

if len(sys.argv) != 2:
    raise SystemExit("Usage: python scripts/subset_font.py /path/to/PretendardVariable.woff2")

root = Path(__file__).resolve().parents[1]
patterns = (
    "_includes/*.html",
    "_layouts/*.html",
    "_posts/*.md",
    "js/*.js",
    "_config.yml",
    "index.md",
    "404.html",
    "study.md",
)
chars = set(range(32, 127))
for pattern in patterns:
    for path in root.glob(pattern):
        chars.update(map(ord, path.read_text(encoding="utf-8")))

font = TTFont(sys.argv[1], recalcTimestamp=False)
options = subset.Options()
options.name_IDs = ["*"]
options.name_languages = ["*"]
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=chars)
subsetter.subset(font)

# The OFL reserves the upstream name. Keep copyright and attribution records.
names = {
    1: "Seoul Study Sans",
    3: "1.309;SeoulStudySans",
    4: "Seoul Study Sans",
    6: "SeoulStudySans-Regular",
    16: "Seoul Study Sans",
    25: "SeoulStudySans",
}
for instance in font["fvar"].instances:
    name_id = instance.postscriptNameID
    if name_id != 0xFFFF:
        style = font["name"].getDebugName(instance.subfamilyNameID)
        names[name_id] = "SeoulStudySans-" + style.replace(" ", "")
for record in font["name"].names:
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
font.save(root / "fonts/study-sans.woff2")
