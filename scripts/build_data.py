"""data/cars.json -> js/cars.js (so the page also works from file://)."""
import html
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
cars = json.loads((ROOT / "data" / "cars.json").read_text())
for c in cars:  # the page inserts these as HTML
    for k in ("title", "description", "transmission", "fuel", "year"):
        c[k] = html.escape(c[k])
    c["mods"] = [html.escape(m) for m in c["mods"]]
(ROOT / "js").mkdir(exist_ok=True)
(ROOT / "js" / "cars.js").write_text("window.CARS = " + json.dumps(cars, ensure_ascii=False, indent=1) + ";\n")
print(len(cars), "cars -> js/cars.js")
