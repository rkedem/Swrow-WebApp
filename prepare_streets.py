
from pathlib import Path
import geopandas as gpd


input_file = (
    Path.home()
    / "SWROW-Datasets"
    / "lion_clean_PairwiseErase"
    / "lion_clean_PairwiseErase.shp"
)


output_folder = Path("data")
output_folder.mkdir(exist_ok=True)

output_file = output_folder / "streets.geojson"


streets = gpd.read_file(input_file, rows=100)


streets = streets[
    streets.geometry.notna() &
    ~streets.geometry.is_empty
].copy()


streets = streets.to_crs(epsg=4326)


streets = streets[
    ["SegmentID", "Street", "geometry"]
]


streets.to_file(output_file, driver="GeoJSON")

print("Success!")
print("Street segments exported:", len(streets))
print("Saved to:", output_file.resolve())
