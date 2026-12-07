
# SWROW | Street Width Explorer

## Project Overview

SWROW (Street Width Right-of-Way) is a web-based GIS application developed as part of an NYC DOT internship project.

The application allows users to explore street segments and view individual sidewalk widths, estimated roadbed widths, and right-of-way (ROW) measurements through an interactive map across New York City.

## Features

- Interactive citywide street map
- Grayscale and satellite basemaps
- Street search and segment selection
- Individual sidewalk width measurements
- Left and right sidewalk classification
- Roadbed and right-of-way width estimates
- Interactive sidewalk measurement transects
- Toggleable sidewalk polygon layer
- Object ID and Segment ID identification
- Detailed measurement information
- Optimized geographic tile loading
- Data sources and methodology documentation
- Responsive design for desktop and mobile devices

## Geographic Coverage

The current MVP covers all five boroughs of New York City:

- Manhattan
- Brooklyn
- Queens
- Bronx
- Staten Island

### Dataset Statistics

| Dataset | Count |
|---|---:|
| Street segments | 143,034 |
| Individual sidewalk transect parts | 975,476 |
| Street segments with measurements for both sidewalks | 89,726 |
| Street segments with roadbed estimates | 130,065 |
| Street segments with ROW estimates | 86,367 |

## Technologies

### Frontend

- HTML
- CSS
- JavaScript
- Leaflet.js
- CARTO
- OpenStreetMap
- Esri World Imagery

### GIS Data Processing

- Python
- GeoPandas
- Shapely
- pandas
- pyproj
- QGIS

## Data Sources

- NYC Sidewalk Polygons
- NYC DCP LION Street Centerline Dataset
- Processed Sidewalk Transect Dataset
- Cyclomedia StreetSmart Imagery (manual measurement reference)

## Measurement Methodology

### Sidewalk Width

Automated perpendicular cross-sections (transects) are used to calculate sidewalk widths.

Sidewalk transect parts are classified as left or right based on street centerline geometry. Individual transect parts can be selected independently through the interactive map.

### Roadbed Width

Roadbed widths are estimated using available LION street-width attributes.

### Right-of-Way Width

Right-of-way widths are estimated using the following formula:

ROW Width = Average Left Sidewalk Width + Estimated Roadbed Width + Average Right Sidewalk Width

ROW estimates are calculated when all three measurements are available.

All displayed width measurements are expressed in feet (ft).

## Integrated Datasets

- `data/citywide_individual/tiles/streets/` — Processed street segments and available width measurements.
- `data/citywide_individual/tiles/transects/` — Individual sidewalk transect geometries and measurements.
- `data/citywide/tiles/polygons/` — Sidewalk polygon geometries.

Geographic datasets are divided into spatial tiles to improve loading performance and reduce unnecessary data requests.

## Data Limitations

- Measurements are approximate and have not been independently validated citywide.
- Some street segments have missing measurements, displayed as N/A.
- Left and right sidewalk classifications are relative to street centerline direction.
- Individual transect parts may represent portions of a sidewalk rather than its complete width.
- Ambiguous sidewalk transect parts are excluded from calculations.
- Roadbed and right-of-way measurements are estimates.
- The application focuses on street segments rather than intersection geometry.
- Measurement availability depends on the quality and coverage of the source GIS datasets.

## How to Run Locally

1. Clone the citywide branch:

   ```bash
   git clone -b citywide https://github.com/rkedem/Swrow-WebApp.git
   ```

2. Open the project folder in VS Code.

3. Run the application using the Live Server extension or start a local HTTP server:

   ```bash
   python -m http.server 8000
   ```

4. Visit http://localhost:8000 in browser if using the Python HTTP server.

The processed geographic datasets are included in the repository. Additional Python processing is not required to run the application.

The local `config.js` file is excluded from version control to protect API credentials. OpenStreetMap is available as a fallback when CARTO configuration is unavailable.

## Project Status

Functional web-based Minimum Viable Product (MVP) with citywide GIS data integration, individual sidewalk measurements, interactive mapping, street search, roadbed and right-of-way estimates, switchable basemaps, optimized geographic data loading, and mobile-responsive design.

Future improvements may include additional measurement validation, improved measurement accuracy, intersection analysis, and performance optimization.

## Team

NYC DOT SWROW Internship Project — Fall 2026
