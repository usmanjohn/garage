"""Pull the latest cars from garage-defend.com into data/cars.json + assets/cars/.

Run: python3 -I scripts/scrape.py   (from the project root)
Used only for the demo, with the owner's permission.
"""
import html
import json
import re
import subprocess
from pathlib import Path

BASE = "https://garage-defend.com"
ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "assets" / "cars"
MAX_CARS = 14
IMGS_PER_CAR = 6
UA = {"User-Agent": "Mozilla/5.0"}


def get(url, binary=False):
    # curl uses the macOS cert store; python.org Python here has no CA bundle
    data = subprocess.run(
        ["curl", "-sSfL", "--max-time", "30", "-A", UA["User-Agent"], url],
        capture_output=True, check=True,
    ).stdout
    return data if binary else data.decode("utf-8", "ignore")


def text_lines(s):
    s = re.sub(r"<script.*?</script>|<style.*?</style>", "", s, flags=re.S)
    s = html.unescape(re.sub(r"<[^>]+>", "\n", s))
    return [l.strip() for l in s.split("\n") if l.strip()]


def field(lines, label):
    for l in lines:
        if l.startswith(label):
            return l[len(label):].strip()
    return ""


def parse_car(url):
    s = get(url)
    lines = text_lines(s)
    title = re.search(r"<title>([^<]*)", s).group(1).split(" - ")[0].strip()
    try:
        i = lines.index("Details")
        desc = lines[i + 1]
        mods = []
        if lines[i + 2].startswith("Modifications"):
            for l in lines[i + 3:]:
                if l == title:
                    break
                mods.append(l)
    except (ValueError, IndexError):
        desc, mods = "", []
    desc = re.split(r"Feel free to contact us", desc)[0].strip()
    imgs = []
    for p in re.findall(r"/uploads/cars/(?!thumbs)[^\"')\s]+\.(?:jpe?g|png|webp)", s):
        if p not in imgs:
            imgs.append(p)
    price = re.sub(r"[^\d]", "", field(lines, "Price(USD):"))
    return {
        "id": re.search(r"-(\d+)$", url).group(1),
        "title": re.sub(r"\s*for sale.*$", "", title, flags=re.I).strip(),
        "year": field(lines, "Year:"),
        "mileage_km": re.sub(r"[^\d]", "", field(lines, "Mileage:")),
        "transmission": field(lines, "Transmission:"),
        "fuel": field(lines, "Fuel:"),
        "price_usd": int(price) if price else None,
        "description": desc,
        "mods": mods,
        "source": url,
        "_imgs": imgs[:IMGS_PER_CAR],
    }


def main():
    home = get(BASE + "/")
    links = []
    for l in re.findall(r'href="(https://garage-defend\.com/cars/inventory/[^/]+/\d+[^"]+)"', home):
        if l not in links:
            links.append(l)
    cars = []
    for url in links[:MAX_CARS]:
        try:
            car = parse_car(url)
        except Exception as e:  # keep going on one bad page
            print("skip", url, e)
            continue
        local = []
        for n, p in enumerate(car.pop("_imgs")):
            name = f"{car['id']}-{n}{Path(p).suffix}"
            dest = IMG_DIR / name
            if not dest.exists():
                dest.write_bytes(get(BASE + p, binary=True))
            local.append(f"assets/cars/{name}")
        car["images"] = local
        cars.append(car)
        print(car["id"], car["title"], car["price_usd"], len(local), "imgs")
    (ROOT / "data" / "cars.json").write_text(json.dumps(cars, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
