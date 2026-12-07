
from pathlib import Path
import geopandas as gpd


data_folder = Path.home() / "SWROW-Datasets"

shapefiles = list(data_folder.rglob("*.shp"))

if not shapefiles:
    print("No shapefiles found!")
    print("Check:", data_folder)

else:
    print(f"Found {len(shapefiles)} shapefile(s)")

    for shp in shapefiles:
        print("\n" + "=" * 50)
        print("Dataset:", shp.name)
        print("File:", shp)
        print("=" * 50)

        try:
            
            gdf = gpd.read_file(shp, rows=5)

            print("\nCoordinate System:")
            print(gdf.crs)

            print("\nGeometry Type:")
            print(gdf.geom_type.unique())

            print("\nAvailable Columns:")
            for column in gdf.columns:
                print("-", column)

            print("\nSample Attribute Data:")
            print(
                gdf.drop(columns="geometry", errors="ignore")
                   .head(3)
                   .to_string(index=False)
            )

        except Exception as e:
            print("Error reading dataset:", e)
