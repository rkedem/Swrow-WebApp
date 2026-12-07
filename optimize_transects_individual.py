
from pathlib import Path
from collections import defaultdict
import json
import math

source = Path(
    "data/citywide_individual/transects_citywide.geojson"
)

output = Path(
    "data/citywide_individual/tiles/transects"
)

output.mkdir(parents=True, exist_ok=True)

GRID_SIZE = 0.01

print("Loading individual sidewalk transects...")

with source.open("r", encoding="utf-8") as f:
    data = json.load(f)

tiles = defaultdict(list)

print("Dividing transects into geographic sections...")

for i, feature in enumerate(data["features"]):

    geometry = feature.get("geometry")

    if not geometry:
        continue

    if geometry["type"] == "LineString":
        coords = geometry["coordinates"]

    elif geometry["type"] == "MultiLineString":
        coords = [
            point
            for line in geometry["coordinates"]
            for point in line
        ]

    else:
        continue

    if not coords:
        continue

    feature["id"] = i

    min_x = min(p[0] for p in coords)
    max_x = max(p[0] for p in coords)
    min_y = min(p[1] for p in coords)
    max_y = max(p[1] for p in coords)

    x_start = math.floor(min_x / GRID_SIZE)
    x_end = math.floor(max_x / GRID_SIZE)

    y_start = math.floor(min_y / GRID_SIZE)
    y_end = math.floor(max_y / GRID_SIZE)

    for x in range(x_start, x_end + 1):
        for y in range(y_start, y_end + 1):
            tiles[f"{x}_{y}"].append(feature)

print("Exporting transect sections...")

for tile_id, features in tiles.items():

    destination = output / f"{tile_id}.geojson"

    with destination.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "type": "FeatureCollection",
                "features": features
            },
            f,
            separators=(",", ":"),
            allow_nan=False
        )

index = {
    "grid_size": GRID_SIZE,
    "tiles": sorted(tiles.keys())
}

with (output / "index.json").open(
    "w", encoding="utf-8"
) as f:
    json.dump(index, f)

files = list(output.glob("*.geojson"))
sizes = [f.stat().st_size for f in files]

print("\n========== RESULTS ==========")
print("Individual sidewalk transects:", len(data["features"]))
print("Geographic sections:", len(files))

if sizes:
    print(
        "Average file size:",
        round(sum(sizes) / len(sizes) / 1024, 2),
        "KB"
    )

    print(
        "Largest file:",
        round(max(sizes) / 1024, 2),
        "KB"
    )

    print(
        "Total size:",
        round(sum(sizes) / 1024 / 1024, 2),
        "MB"
    )

print("Output folder:", output)
print("Optimization completed!")
