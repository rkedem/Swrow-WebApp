from pathlib import Path
import geopandas as gpd
from shapely.geometry import box

base = Path.home() / "Swrow-datasets" / "v2"

output = Path(__file__).resolve().parent / "data"
output.mkdir(exist_ok=True)

files = list((base / "sidewalk_row").rglob("*.shp"))

if not files:
    raise FileNotFoundError("Sidewalk shapefile not found.")

source = files[0]

source_crs = gpd.read_file(source, rows=1).crs

print("Source CRS:", source_crs)

area = gpd.GeoSeries(
    [box(-73.990, 40.774, -73.968, 40.788)],
    crs="EPSG:4326"
).to_crs(source_crs)

print("Loading sidewalk polygons...")

sidewalks = gpd.read_file(
    source,
    bbox=tuple(area.total_bounds)
)

sidewalks = sidewalks[["geometry"]].copy()

sidewalks = gpd.clip(sidewalks, area)

sidewalks = sidewalks[
    sidewalks.geom_type.isin(["Polygon", "MultiPolygon"])
].copy()

if sidewalks.empty:
    raise ValueError("No sidewalk polygons found.")

sidewalks = sidewalks.to_crs("EPSG:4326")

output_file = output / "sidewalk_row.geojson"

sidewalks.to_file(output_file, driver="GeoJSON")

print("Success!")
print("Sidewalk polygons:", len(sidewalks))
print("Saved to:", output_file)
print("File size:", round(output_file.stat().st_size / 1024**2, 2), "MB")