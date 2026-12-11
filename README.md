
# SWROW | Street Width Explorer

## Live Application

[Launch SWROW – Street Width Explorer](https://rkedem.github.io/Swrow-WebApp/)

## Project Overview

SWROW (Street Width Right-of-Way) is a web-based GIS application developed as part of the Fall 2026 NYC Department of Transportation (NYC DOT) internship program.

The application allows users to explore street segments and view sidewalk widths, estimated roadbed widths, and right-of-way (ROW) measurements across all five boroughs of New York City.

The project aims to make geographic data and street width measurements more accessible through an interactive, user-friendly web application.

## Features

- Interactive citywide street map
- Black & White (CARTO), Street Map, and Satellite Imagery basemaps
- Street search and segment selection
- Individual sidewalk width measurements
- Left and right sidewalk classification
- Average sidewalk widths by street segment
- Roadbed and right-of-way width estimates
- Interactive sidewalk transects and polygon layers
- Object ID and Segment ID identification
- Optimized geographic data loading through geographic tiling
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
- **Development Tools:** Visual Studio Code, Git, GitHub
- **Deployment:** GitHub Pages, GitHub Actions

## Data Sources

- NYC Sidewalk Polygons
- NYC DCP LION Street Centerline Dataset
- Processed Sidewalk Transect Dataset
- Cyclomedia StreetSmart Imagery (manual measurement and reference)

## Measurement Methodology

### Sidewalk Width

Sidewalk widths are calculated using clipped sidewalk transects. Measurements are classified as left or right relative to the direction of the street centerline.

Average sidewalk widths are calculated separately for each side of a street segment.

### Roadbed Width

Roadbed widths are estimated using available LION street-width attributes.

### Right-of-Way Width

Right-of-way width is estimated using the following formula:

**ROW Width = Average Left Sidewalk Width + Estimated Roadbed Width + Average Right Sidewalk Width**

ROW estimates are calculated only when all three measurements are available.

All measurements are displayed in feet (ft) and calculated separately for each street segment.

## Performance Optimization

To improve application performance, large geographic datasets are divided into smaller geographic tiles.

The application dynamically loads the data needed for the visible map area instead of loading the entire citywide dataset at once. This reduces unnecessary data loading and improves usability on desktop and mobile devices.

## Data Limitations

- Measurements are approximate and require further validation.
- Missing or unavailable measurements are displayed as N/A.
- Individual transect parts may represent partial sidewalk widths.
- Left and right sidewalk classifications depend on street centerline direction.
- Roadbed and ROW measurements are estimates.
- Estimated ROW widths do not represent official legal right-of-way boundaries.
- Intersection geometry is excluded from the current measurement methodology.
- Large geographic datasets may affect performance depending on device capabilities and internet connection.

## How to Run Locally

1. Clone the citywide branch:

   ```bash
   git clone -b citywide https://github.com/rkedem/Swrow-WebApp.git
   ```

2. Navigate to the project folder:

   ```bash
   cd Swrow-WebApp
   ```

3. Open the project folder in Visual Studio Code.

4. Run the application using Live Server or start a local HTTP server:

   ```bash
   python -m http.server 8000
   ```

5. Open the following address in browser:

   http://localhost:8000

The processed datasets are included in the repository. OpenStreetMap is available as a fallback when local CARTO configuration is unavailable.

## Project Status

Successfully developed and deployed a functional citywide Minimum Viable Product (MVP) through GitHub Pages.

## Future Improvements

- Additional measurement validation
- Improved intersection analysis
- Improved roadbed measurements for complex street geometries
- Further geographic data and performance optimization
- Continued improvements to mobile usability

## Team

**NYC Department of Transportation (NYC DOT)**  
Asset Management Unit  
Fall 2026 Internship Project

### Project Team

- Alexandra Rahman
- Lin Wang
- Rusha Limbu

### Project Supervisor

Maddalena Romano, GISP

