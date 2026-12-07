let map;
let streetLayer;
let transectLayer;
let sidewalkLayer;
let layerControl;
let searchMarker;

let selectedLocation = {
  name: "Select a street segment",
  borough: "New York City",
  sidewalk: "N/A",
  roadbed: "N/A",
  row: "N/A",
  note: "Click a blue street segment or orange sidewalk transect."
};




function showPage(pageId) {

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageId);

  if (!selectedPage) {
    console.error("Page not found:", pageId);
    return;
  }

  selectedPage.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  window.scrollTo(0, 0);

  updateMeasurements();

  if (pageId === "explore") {
    setTimeout(initializeMap, 100);
  }
}




function initializeMap() {

  if (!map) {

    map = L.map("map", {
      zoomControl: true
    }).setView(
      [40.7765, -73.9805],
      15
    );


  

    const streetMap = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }
    );


    

    const satelliteMap = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri and imagery contributors",
        maxZoom: 19
      }
    );


    const baseMaps = {};

    let defaultMap = streetMap;


  

    if (window.CARTO_API_KEY) {

      const cartoMap = L.tileLayer(
        `https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=${encodeURIComponent(window.CARTO_API_KEY)}`,
        {
          attribution:
            "&copy; OpenStreetMap contributors &copy; CARTO",
          maxZoom: 20
        }
      );

      baseMaps["Black & White (CARTO)"] = cartoMap;

      defaultMap = cartoMap;
    }

    baseMaps["Street Map"] = streetMap;

    baseMaps["Satellite Imagery"] = satelliteMap;

    defaultMap.addTo(map);


  

    map.createPane("sidewalkPane");

    map.getPane("sidewalkPane").style.zIndex = 350;

    map.getPane("sidewalkPane").style.pointerEvents = "none";


    map.createPane("transectsPane");

    map.getPane("transectsPane").style.zIndex = 450;


   

    layerControl = L.control.layers(
      baseMaps,
      {},
      {
        collapsed: true,
        position: "topright"
      }
    ).addTo(map);


   

    loadStreetSegments();

    loadSidewalkTransects();

    loadSidewalkPolygons();

  }

  map.invalidateSize();
}




function formatWidth(value) {

  if (
    value == null ||
    !Number.isFinite(Number(value)) ||
    Number(value) <= 0
  ) {
    return "N/A";
  }

  return Number(value).toFixed(1) + " ft";
}




async function loadStreetSegments() {

  try {

    console.log("Loading street dataset...");

    const response = await fetch(
      "./data/streets_final.geojson"
    );

    if (!response.ok) {
      throw new Error(
        "Failed to load streets_final.geojson"
      );
    }

    const data = await response.json();

    streetLayer = L.geoJSON(data, {

      style: {
        color: "#1769b2",
        weight: 6,
        opacity: 0.9
      },

      bubblingMouseEvents: false,

      onEachFeature: function(feature, layer) {

        const p = feature.properties || {};

        const streetName =
          p.Street || "Unnamed Street";

        const segmentID =
          p.SegmentID ?? "N/A";

        const objectID =
          p.Object_ID ?? "N/A";


      

        const tooltipContent =
          document.createElement("div");

        tooltipContent.textContent = streetName;

        layer.bindTooltip(tooltipContent, {
          sticky: true
        });


       

        const popupContent =
          document.createElement("div");

        const popupTitle =
          document.createElement("strong");

        popupTitle.textContent = streetName;

        const popupObjectID =
          document.createElement("div");

        popupObjectID.textContent =
          "Object_ID: " + objectID;

        const popupSegmentID =
          document.createElement("div");

        popupSegmentID.textContent =
          "SegmentID: " + segmentID;

        const popupSidewalk =
          document.createElement("div");

        popupSidewalk.textContent =
          "Sidewalk: " + formatWidth(p.avg_width_ft);

        const popupRoadbed =
          document.createElement("div");

        popupRoadbed.textContent =
          "Roadbed: " + formatWidth(p.roadbed_est_ft);

        const popupROW =
          document.createElement("div");

        popupROW.textContent =
          "Right-of-Way: " + formatWidth(p.row_est_ft);

        popupContent.append(
          popupTitle,
          popupObjectID,
          popupSegmentID,
          popupSidewalk,
          popupRoadbed,
          popupROW
        );

        layer.bindPopup(popupContent);


      

        layer.on("click", function(event) {

          if (event.originalEvent) {
            L.DomEvent.stopPropagation(
              event.originalEvent
            );
          }

          console.log(
            "Clicked street:",
            streetName,
            "Object ID:",
            objectID,
            "Segment ID:",
            segmentID
          );

          selectedLocation = {

            name: streetName,

            borough: "Manhattan, NYC",

            sidewalk: formatWidth(p.avg_width_ft),

            roadbed: formatWidth(p.roadbed_est_ft),

            row: formatWidth(p.row_est_ft),

            note:
              "Object_ID: " + objectID +
              " | SegmentID: " + segmentID +
              " | Median: " + formatWidth(p.median_width_ft) +
              " | Min: " + formatWidth(p.min_width_ft) +
              " | Max: " + formatWidth(p.max_width_ft) +
              " | Transects: " + (p.transect_count ?? 0)

          };

          updateMeasurements();

          streetLayer.resetStyle();

          layer.setStyle({
            color: "#f59e0b",
            weight: 9,
            opacity: 1
          });

          layer.bringToFront();

          if (event.latlng) {
            layer.openPopup(event.latlng);
          } else {
            layer.openPopup();
          }

        });

      }

    }).addTo(map);


    const bounds = streetLayer.getBounds();

    if (bounds.isValid()) {

      map.fitBounds(bounds, {
        padding: [20, 20]
      });

    }

    console.log(
      "Successfully loaded",
      streetLayer.getLayers().length,
      "street segments."
    );

  } catch (error) {

    console.error(
      "Error loading street segments:",
      error
    );

    const status =
      document.getElementById("search-status");

    if (status) {

      status.textContent =
        "Unable to load street data. Check streets_final.geojson.";

    }

  }

}




async function loadSidewalkTransects() {

  try {

    console.log("Loading sidewalk transects...");

    const response = await fetch(
      "./data/transects_v2.geojson"
    );

    if (!response.ok) {

      throw new Error(
        "Failed to load transects_v2.geojson"
      );

    }

    const data = await response.json();

    transectLayer = L.geoJSON(data, {

      pane: "transectsPane",

      style: {
        color: "#e87917",
        weight: 3,
        opacity: 0.9
      },

      bubblingMouseEvents: false,

      onEachFeature: function(feature, layer) {

        const p = feature.properties || {};

        const widthText =
          formatWidth(p.width_ft);

        const objectID =
          p.Object_ID ?? "N/A";


       

        const tooltipContent =
          document.createElement("span");

        tooltipContent.textContent =
          "Sidewalk Width: " + widthText;

        layer.bindTooltip(tooltipContent, {
          sticky: true
        });


       

        const popupContent =
          document.createElement("div");

        const popupTitle =
          document.createElement("strong");

        popupTitle.textContent =
          "Sidewalk Transect";

        const popupWidth =
          document.createElement("div");

        popupWidth.textContent =
          "Width: " + widthText;

        const popupID =
          document.createElement("div");

        popupID.textContent =
          "Street Object ID: " + objectID;

        popupContent.append(
          popupTitle,
          popupWidth,
          popupID
        );

        layer.bindPopup(popupContent);


      

        layer.on("click", function(event) {

          if (event.originalEvent) {

            L.DomEvent.stopPropagation(
              event.originalEvent
            );

          }

          console.log(
            "Selected sidewalk transect:",
            objectID,
            widthText
          );

          selectedLocation = {

            name: "Sidewalk Transect",

            borough: "Manhattan, NYC",

            sidewalk: widthText,

            roadbed: "N/A",

            row: "N/A",

            note:
              "Street Object ID: " + objectID +
              " | Individual clipped sidewalk transect measurement."

          };

          updateMeasurements();

          transectLayer.resetStyle();

          layer.setStyle({
            color: "#d9480f",
            weight: 6,
            opacity: 1
          });

          layer.openPopup(event.latlng);

        });

      }

    }).addTo(map);


    

    layerControl.addOverlay(
      transectLayer,
      "Sidewalk Transects"
    );

    console.log(
      "Successfully loaded",
      transectLayer.getLayers().length,
      "sidewalk transects."
    );

  } catch (error) {

    console.error(
      "Error loading sidewalk transects:",
      error
    );

  }

}




async function loadSidewalkPolygons() {

  try {

    console.log("Loading sidewalk polygons...");

    const response = await fetch(
      "./data/sidewalk_row.geojson"
    );

    if (!response.ok) {

      throw new Error(
        "Failed to load sidewalk_row.geojson"
      );

    }

    const data = await response.json();

    sidewalkLayer = L.geoJSON(data, {

      pane: "sidewalkPane",

      interactive: false,

      style: {
        color: "#15803d",
        weight: 1,
        opacity: 0.9,
        fillColor: "#22c55e",
        fillOpacity: 0.35
      }

    });


   

    layerControl.addOverlay(
      sidewalkLayer,
      "Sidewalk Polygons"
    );

    console.log(
      "Successfully loaded",
      sidewalkLayer.getLayers().length,
      "sidewalk polygons."
    );

  } catch (error) {

    console.error(
      "Error loading sidewalk polygons:",
      error
    );

  }

}




function updateMeasurements() {

  const street = selectedLocation;

  document.getElementById("selected-street").textContent =
    street.name;

  document.getElementById("selected-borough").textContent =
    street.borough;

  document.getElementById("sidewalk-width").textContent =
    street.sidewalk;

  document.getElementById("roadbed-width").textContent =
    street.roadbed;

  document.getElementById("row-width").textContent =
    street.row;

  document.getElementById("measurement-note").textContent =
    street.note;

  document.getElementById("detail-street").textContent =
    street.name + ", " + street.borough;

  document.getElementById("detail-sidewalk").textContent =
    street.sidewalk;

  document.getElementById("detail-roadbed").textContent =
    street.roadbed;

  document.getElementById("detail-row").textContent =
    street.row;

  document.getElementById("detail-note").textContent =
    street.note;

}




async function searchStreet() {

  const input =
    document.getElementById("search");

  const query = input.value.trim();

  const status =
    document.getElementById("search-status");

  if (!query) {

    status.textContent =
      "Please enter a street name.";

    return;

  }


  

  if (streetLayer) {

    let foundLayer = null;

    streetLayer.eachLayer(function(layer) {

      if (foundLayer) return;

      const properties =
        layer.feature.properties || {};

      const streetName =
        (properties.Street || "").toLowerCase();

      if (streetName.includes(query.toLowerCase())) {

        foundLayer = layer;

      }

    });

    if (foundLayer) {

      const bounds = foundLayer.getBounds();

      if (bounds.isValid()) {

        map.fitBounds(bounds, {
          maxZoom: 17,
          padding: [40, 40]
        });

      }

      foundLayer.fire("click");

      status.textContent =
        "Street found in the loaded GIS dataset.";

      return;

    }

  }


  

  status.textContent = "Searching NYC...";

  try {

    const url =
      "https://nominatim.openstreetmap.org/search?" +
      new URLSearchParams({
        q: query + ", New York City, New York, USA",
        format: "json",
        limit: "1",
        countrycodes: "us",
        viewbox: "-74.26,40.92,-73.68,40.49",
        bounded: "1"
      });

    const response = await fetch(url);

    if (!response.ok) {

      throw new Error(
        "Search service unavailable."
      );

    }

    const results = await response.json();

    if (results.length === 0) {

      status.textContent =
        "No NYC location found. Try another street.";

      return;

    }

    const result = results[0];

    const lat = parseFloat(result.lat);

    const lng = parseFloat(result.lon);

    selectedLocation = {

      name: query,

      borough: "NYC",

      sidewalk: "N/A",

      roadbed: "N/A",

      row: "N/A",

      note:
        "Location found, but width data is not available."

    };

    updateMeasurements();

    map.setView([lat, lng], 16);

    if (searchMarker) {

      map.removeLayer(searchMarker);

    }

    searchMarker = L.marker(
      [lat, lng]
    ).addTo(map);

    searchMarker.bindPopup(
      document.createTextNode(result.display_name)
    ).openPopup();

    status.textContent =
      "Location found. No verified measurements available.";

  } catch (error) {

    console.error(
      "Street search error:",
      error
    );

    status.textContent =
      "Search unavailable. Please try again.";

  }

}




document.getElementById("search")
  .addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

      searchStreet();

    }

  });




updateMeasurements();