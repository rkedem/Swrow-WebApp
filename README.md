
# SWROW | Street Width Explorer

## Project Overview
SWROW (Street Width Right-of-Way) is a web-based GIS application developed as part of an NYC DOT internship project.

The application aims to help users explore NYC streets and view available sidewalk, roadbed, and right-of-way width measurements through an interactive map.

## Features
- Interactive NYC street map
- Street and location search
- Street-width measurement display
- Data sources and measurement details
- Responsive design for desktop and mobile

## Technologies
**Frontend**
- HTML
- CSS
- JavaScript
- Leaflet.js
- OpenStreetMap

**GIS Data Processing (Planned)**
- Python
- GeoPandas
- Shapely
- pandas
- pyproj
- Folium

## Data Sources
- NYC OTI Roadbed Dataset
- NYC Sidewalk Polygons
- Cyclomedia StreetSmart Imagery
- NYC DCP LION (under evaluation)

## How to Run Locally

1. Clone the repository.
2. Open the project folder in VS Code.
3. Open a terminal and run:

   python -m http.server 8000

4. Visit http://localhost:8000 in your browser.

## Project Status
Frontend prototype completed.

The interactive map currently uses demonstration measurements. Real GIS datasets and street-width calculations have not yet been integrated.

## Team
NYC DOT SWROW Internship Project — Fall 2026
