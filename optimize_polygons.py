
from pathlib import Path
from collections import defaultdict
from shapely.geometry import mapping
import geopandas as gpd
import json
import math

base = Path.home() / "Swrow-datasets" / "v2"

source = next(
    (base / "sidewalk_row").rglob("*.shp")
)

output = Path("data/citywide/tiles/polygons")
output.mkdir(parents=True, exist_ok=True)

GRID_SIZE = 0.01

print("Loading citywide sidewalk polygons...")

data = gpd.read_file(source)

print("Original CRS:", data.crs)
print("Original records:", len(data))

data = data.to_crs(epsg=4326)

tiles = defaultdict(list)
processed = 0

print("Dividing sidewalk polygons into geographic sections...")

for i, geometry in enumerate(data.geometry):

    if geometry is None or geometry.is_empty:
        continue

    if geometry.geom_type not in [
        "Polygon", "MultiPolygon"
    ]:
        continue

    min_x, min_y, max_x, max_y = geometry.bounds

    if not all(math.isfinite(v) for v in geometry.bounds):
        continue

    feature = {
        "type": "Feature",
        "id": i,
        "properties": {},
        "geometry": mapping(geometry)
    }

    x_start = math.floor(min_x / GRID_SIZE)
    x_end = math.floor(max_x / GRID_SIZE)

    y_start = math.floor(min_y / GRID_SIZE)
    y_end = math.floor(max_y / GRID_SIZE)

    for x in range(x_start, x_end + 1):
        for y in range(y_start, y_end + 1):
            tiles[f"{x}_{y}"].append(feature)

    processed += 1

print("Exporting polygon sections...")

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
print("Original polygons:", len(data))
print("Processed polygons:", processed)
print("Geographic sections:", len(files))

if sizes:
    print("Average file size:",
          round(sum(sizes) / len(sizes) / 1024, 2),
          "KB")

    print("Largest file:",
          round(max(sizes) / 1024, 2),
          "KB")

    print("Total size:",
          round(sum(sizes) / 1024 / 1024, 2),
          "MB")

print("Output folder:", output)
print("Optimization completed!")
