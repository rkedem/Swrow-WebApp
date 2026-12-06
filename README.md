
# SWROW | Street Width Explorer

## Project Overview

SWROW (Street Width Right-of-Way) is a web-based GIS application developed as part of an NYC DOT internship project.

The application allows users to explore street segments and view available sidewalk, roadbed, and right-of-way (ROW) width measurements through an interactive map.

## Features

- Interactive street map with a grayscale basemap
- Street search and segment selection
- Sidewalk, roadbed, and right-of-way width visualization
- Sidewalk measurement transect visualization
- Integrated GIS datasets
- Detailed measurement information
- Data sources and methodology documentation
- Responsive design for desktop and mobile devices

## Geographic Coverage

The current MVP focuses on selected street segments within the Upper West Side of Manhattan, New York City.

## Technologies

### Frontend

- HTML
- CSS
- JavaScript
- Leaflet.js
- CARTO
- OpenStreetMap

### GIS Data Processing

- Python
- GeoPandas
- Shapely
- pandas
- pyproj
- QGIS

## Data Sources

- NYC OTI Roadbed Dataset
- NYC Sidewalk Polygons
- NYC DCP LION Street Centerline Dataset
- Cyclomedia StreetSmart Imagery (manual measurement reference)

## Measurement Methodology

Manual measurements and automated perpendicular cross-sections (transects) are used to estimate street widths.

Processed GIS measurements are associated with street segments and visualized through the interactive map.

All displayed width measurements are expressed in feet (ft).

## Integrated Datasets

- `data/streets_final.geojson` — Processed street segments and available width measurements.
- `data/transects_v2.geojson` — Measurement transect geometries.

## Data Limitations

- Measurements are approximate.
- Some street segments have missing measurement values, displayed as N/A.
- Geographic coverage is limited to the current study area.
- The current study focuses on street segments rather than intersection geometry.
- Measurement availability depends on the quality and coverage of the source GIS datasets.

## How to Run Locally

1. Clone the repository and switch to the `frontend` branch.
2. Open the project folder in VS Code.
3. Configure the required local `config.js` file.
4. Open a terminal and run:

   ```bash
   python -m http.server 8000
   ```

5. Visit http://localhost:8000 in browser.

Note: The local configuration file is excluded from version control to protect API credentials.

## Project Status

Functional web-based Minimum Viable Product (MVP) with integrated GIS datasets, interactive mapping, street search, width measurements, transect visualization, and mobile-responsive design.

Future improvements may include expanded geographic coverage, improved measurement accuracy, and additional data validation.

## Team

NYC DOT SWROW Internship Project — Fall 2026
