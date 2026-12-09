# SWROW | Street Width Explorer

## Live Application

[Launch SWROW – Street Width Explorer](https://rkedem.github.io/Swrow-WebApp/)

## Project Overview

SWROW (Street Width Right-of-Way) is a web-based GIS application developed as part of the Fall 2026 NYC DOT internship program.

The application allows users to explore street segments and view sidewalk widths, estimated roadbed widths, and right-of-way (ROW) measurements across all five boroughs of New York City.

## Features

- Interactive citywide street map
- Black & White (CARTO), Street Map, and Satellite Imagery basemaps
- Street search and segment selection
- Individual sidewalk width measurements
- Left and right sidewalk classification
- Roadbed and right-of-way width estimates
- Interactive sidewalk transects and polygon layers
- Object ID and Segment ID identification
- Optimized geographic data loading
- Responsive design for desktop and mobile devices

## Dataset Statistics

| Dataset | Count |
| --- | ---: |
| Street segments | 143,034 |
| Individual sidewalk transect parts | 975,476 |
| Street segments with both sidewalk measurements | 89,726 |
| Street segments with roadbed estimates | 130,065 |
| Street segments with ROW estimates | 86,367 |

## Technologies

- **Frontend:** HTML, CSS, JavaScript, Leaflet.js
- **GIS and Data Processing:** Python, GeoPandas, Shapely, pandas, pyproj, QGIS
- **Basemaps:** CARTO, OpenStreetMap, Esri World Imagery
- **Development and Deployment:** VS Code, Git, GitHub, GitHub Pages, GitHub Actions

## Data Sources

- NYC Sidewalk Polygons
- NYC DCP LION Street Centerline Dataset
- Processed Sidewalk Transect Dataset
- Cyclomedia StreetSmart Imagery

## Measurement Methodology

- **Sidewalk Width:** Calculated using sidewalk transects classified as left or right relative to the street centerline.
- **Roadbed Width:** Estimated using available LION street-width attributes.
- **Right-of-Way Width:** Calculated by adding the average left sidewalk width, estimated roadbed width, and average right sidewalk width.

All measurements are displayed in feet (ft).

Measurements are calculated separately for each street segment.

## Data Limitations

- Measurements are approximate and require further validation.
- Missing measurements are displayed as N/A.
- Individual transect parts may represent partial sidewalk widths.
- Roadbed and ROW measurements are estimates.
- Intersection geometry is not included in the current measurement methodology.

## How to Run Locally

1. Clone the citywide branch:

   `git clone -b citywide https://github.com/rkedem/Swrow-WebApp.git`

2. Open the project folder in VS Code.
3. Run the application using Live Server or:

   `python -m http.server 8000`

4. Open http://localhost:8000 in browser.

The processed datasets are included in the repository. OpenStreetMap is available as a fallback when local CARTO configuration is unavailable.

## Project Status

Successfully developed and deployed a functional citywide Minimum Viable Product (MVP) through GitHub Pages.

Future improvements include additional measurement validation, intersection analysis, and performance optimization.

## Team

NYC DOT-Fall 2026 Internship Project


**Project Supervisor:** Maddalena Romano, GISP
