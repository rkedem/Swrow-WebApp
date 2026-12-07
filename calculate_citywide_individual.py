
from pathlib import Path
import geopandas as gpd
import pandas as pd

base = Path.home() / "Swrow-datasets" / "v2"

output = (
    Path(__file__).resolve().parent
    / "data"
    / "citywide_individual"
)

output.mkdir(parents=True, exist_ok=True)

print("Loading street centerlines...")

street_file = next(
    (base / "lion_clean").rglob("*.shp")
)

streets = gpd.read_file(
    street_file,
    columns=[
        "Object_ID",
        "SegmentID",
        "Street",
        "LBoro",
        "RBoro",
        "StreetWidt",
        "StreetWi_1"
    ]
).to_crs("EPSG:2263")

print("Loading sidewalk transects...")

transect_file = next(
    (base / "sidewalk_transect_clip").rglob("*.shp")
)

transects = gpd.read_file(
    transect_file,
    columns=["Object_ID", "SegmentID"]
).to_crs("EPSG:2263")

for frame in [streets, transects]:
    frame["Object_ID"] = pd.to_numeric(
        frame["Object_ID"], errors="coerce"
    )

    frame.dropna(subset=["Object_ID"], inplace=True)

    frame["Object_ID"] = frame["Object_ID"].astype(int)

if streets["Object_ID"].duplicated().any():
    raise ValueError("Duplicate street Object IDs found")

print("Calculating roadbed widths...")

for col in ["StreetWidt", "StreetWi_1"]:
    streets[col] = pd.to_numeric(
        streets[col], errors="coerce"
    )

    streets[col] = streets[col].where(
        streets[col] > 0
    )

streets["roadbed_est_ft"] = streets[
    ["StreetWidt", "StreetWi_1"]
].mean(axis=1)

centerlines = dict(
    zip(streets["Object_ID"], streets.geometry)
)

def identify_side(centerline, point):
    distance = centerline.project(point)

    start = centerline.interpolate(
        max(0, distance - 1)
    )

    end = centerline.interpolate(
        min(centerline.length, distance + 1)
    )

    dx = end.x - start.x
    dy = end.y - start.y

    px = point.x - start.x
    py = point.y - start.y

    cross = dx * py - dy * px

    if cross > 0.000001:
        return "Left"

    if cross < -0.000001:
        return "Right"

    return None

print("Separating individual sidewalks...")

records = []
rejected_parts = 0
unmatched = 0

total = len(transects)

for number, row in enumerate(
    transects.itertuples(index=False), start=1
):
    if number % 50000 == 0:
        print(f"Processed {number:,} / {total:,}")

    object_id = row.Object_ID
    geometry = row.geometry

    centerline = centerlines.get(object_id)

    if centerline is None or centerline.is_empty:
        unmatched += 1
        continue

    if geometry is None or geometry.is_empty:
        continue

    if geometry.geom_type == "MultiLineString":
        parts = list(geometry.geoms)

    elif geometry.geom_type == "LineString":
        parts = [geometry]

    else:
        continue

    for part_number, part in enumerate(parts):

        if part.length <= 0:
            continue

        points = [
            part.interpolate(f, normalized=True)
            for f in [0, 0.5, 1]
        ]

        sides = [
            identify_side(centerline, point)
            for point in points
        ]

        if None in sides or len(set(sides)) != 1:
            rejected_parts += 1
            continue

        records.append({
            "Object_ID": object_id,
            "SegmentID": row.SegmentID,
            "transect_id": number,
            "part_id": part_number,
            "side": sides[0],
            "width_ft": part.length,
            "geometry": part
        })

individual = gpd.GeoDataFrame(
    records,
    geometry="geometry",
    crs="EPSG:2263"
)

print("Calculating individual sidewalk statistics...")

side_measurements = (
    individual.groupby(
        ["Object_ID", "transect_id", "side"]
    )["width_ft"]
    .sum()
    .reset_index()
)

for side in ["Left", "Right"]:

    prefix = side.lower()

    stats = (
        side_measurements[
            side_measurements["side"] == side
        ]
        .groupby("Object_ID")["width_ft"]
        .agg(["mean", "median", "min", "max", "count"])
        .rename(columns={
            "mean": f"{prefix}_avg_width_ft",
            "median": f"{prefix}_median_width_ft",
            "min": f"{prefix}_min_width_ft",
            "max": f"{prefix}_max_width_ft",
            "count": f"{prefix}_transect_count"
        })
        .reset_index()
    )

    streets = streets.merge(
        stats,
        on="Object_ID",
        how="left"
    )

print("Calculating ROW widths...")

streets["row_est_ft"] = (
    streets["roadbed_est_ft"]
    + streets["left_avg_width_ft"]
    + streets["right_avg_width_ft"]
)

boroughs = {
    1: "Manhattan",
    2: "Bronx",
    3: "Brooklyn",
    4: "Queens",
    5: "Staten Island"
}

streets["borough"] = (
    pd.to_numeric(streets["LBoro"], errors="coerce")
    .map(boroughs)
    .fillna(
        pd.to_numeric(
            streets["RBoro"], errors="coerce"
        ).map(boroughs)
    )
    .fillna("NYC")
)

width_columns = [
    "left_avg_width_ft",
    "left_median_width_ft",
    "left_min_width_ft",
    "left_max_width_ft",
    "right_avg_width_ft",
    "right_median_width_ft",
    "right_min_width_ft",
    "right_max_width_ft",
    "roadbed_est_ft",
    "row_est_ft"
]

streets[width_columns] = streets[
    width_columns
].round(2)

count_columns = [
    "left_transect_count",
    "right_transect_count"
]

streets[count_columns] = streets[
    count_columns
].fillna(0).astype(int)

individual["width_ft"] = individual[
    "width_ft"
].round(2)

streets = streets[
    [
        "Object_ID",
        "SegmentID",
        "Street",
        "borough",
        *width_columns,
        *count_columns,
        "geometry"
    ]
]

print("Converting coordinate systems...")

streets = streets.to_crs("EPSG:4326")
individual = individual.to_crs("EPSG:4326")

print("Exporting citywide streets...")

streets.to_file(
    output / "streets_citywide_final.geojson",
    driver="GeoJSON"
)

print("Exporting individual sidewalk transects...")

individual.to_file(
    output / "transects_citywide.geojson",
    driver="GeoJSON"
)

print("\n========== RESULTS ==========")

print("Total streets:", len(streets))
print("Original transects:", total)
print("Individual sidewalk parts:", len(individual))
print("Rejected ambiguous parts:", rejected_parts)
print("Unmatched transects:", unmatched)

left = streets["left_avg_width_ft"].notna()
right = streets["right_avg_width_ft"].notna()

print("Streets with both sidewalks:", (left & right).sum())
print("Streets with only one sidewalk:", (left ^ right).sum())
print("Streets without sidewalks:", (~left & ~right).sum())

for col in [
    "left_avg_width_ft",
    "right_avg_width_ft",
    "roadbed_est_ft",
    "row_est_ft"
]:
    count = streets[col].notna().sum()
    coverage = count / len(streets) * 100

    print(f"{col}: {count:,} ({coverage:.2f}%)")

print("\nCoverage by borough:")

print(
    streets.groupby("borough")[
        [
            "left_avg_width_ft",
            "right_avg_width_ft",
            "roadbed_est_ft",
            "row_est_ft"
        ]
    ].count()
)

print("\nSample verification:")

print(
    streets[
        streets["Object_ID"].isin(
            [140077, 140348, 140355]
        )
    ][
        [
            "Object_ID",
            "Street",
            "left_avg_width_ft",
            "right_avg_width_ft",
            "roadbed_est_ft",
            "row_est_ft"
        ]
    ].to_string(index=False)
)

print("\nFiles saved in:", output)

for file in output.glob("*.geojson"):
    print(
        file.name,
        round(file.stat().st_size / 1024**2, 2),
        "MB"
    )

print("Completed successfully!")
