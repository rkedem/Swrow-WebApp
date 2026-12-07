
let map;
let streetLayer;
let transectLayer;
let sidewalkLayer;
let layerControl;
let searchMarker;
let refreshTimer;

const tileRoots = {
  streets: "./data/citywide_individual/tiles/streets/",
  transects: "./data/citywide_individual/tiles/transects/",
  polygons: "./data/citywide/tiles/polygons/"
};

const tileStates = {};

let selectedLocation = {
  name: "Select a street segment",
  borough: "New York City",
  sidewalk: "N/A",
  roadbed: "N/A",
  row: "N/A",
  note: "Click a blue street or an orange sidewalk transect to view measurements."
};

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageId);

  if (!selectedPage) return;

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
      zoomControl: true,
      preferCanvas: false
    }).setView([40.7765, -73.9805], 15);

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

    map.on("moveend zoomend", scheduleRefresh);

    map.on("overlayadd overlayremove", function() {
      refreshAllLayers();
    });
  }

  map.invalidateSize();
  scheduleRefresh();
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);

  refreshTimer = setTimeout(
    refreshAllLayers,
    150
  );
}

function refreshAllLayers() {
  Object.keys(tileStates).forEach(name => {
    refreshTiles(name);
  });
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

function setStatus(message) {
  const status = document.getElementById("search-status");

  if (status) {
    status.textContent = message;
  }
}

function createTextElement(tag, content) {
  const element = document.createElement(tag);
  element.textContent = content;
  return element;
}

async function registerTileLayer(
  name,
  layer,
  minZoom,
  maxTiles,
  cacheLimit
) {
  try {
    const response = await fetch(
      tileRoots[name] + "index.json"
    );

    if (!response.ok) {
      throw new Error("Unable to load " + name + " index.");
    }

    const index = await response.json();

    tileStates[name] = {
      layer: layer,
      size: index.grid_size,
      ids: new Set(index.tiles),
      minZoom: minZoom,
      maxTiles: maxTiles,
      cacheLimit: cacheLimit,
      cache: new Map(),
      controller: null,
      request: 0,
      signature: null
    };

    await refreshTiles(name);

  } catch (error) {
    console.error(name + " index error:", error);
    setStatus("Unable to initialize " + name + " data.");
  }
}

async function refreshTiles(name) {
  const state = tileStates[name];

  if (!state) return;

  const request = ++state.request;

  if (state.controller) {
    state.controller.abort();
  }

  state.controller = new AbortController();

  const signal = state.controller.signal;

  if (
    !map.hasLayer(state.layer) ||
    map.getZoom() < state.minZoom
  ) {
    state.layer.clearLayers();
    state.signature = null;

    if (name === "streets") {
      setStatus("Zoom in to see street measurements.");
    }

    return;
  }

  const bounds = map.getBounds();
  const size = state.size;
  const ids = [];

  const xStart = Math.floor(bounds.getWest() / size);
  const xEnd = Math.floor(bounds.getEast() / size);
  const yStart = Math.floor(bounds.getSouth() / size);
  const yEnd = Math.floor(bounds.getNorth() / size);

  for (let x = xStart; x <= xEnd; x++) {
    for (let y = yStart; y <= yEnd; y++) {
      const id = `${x}_${y}`;

      if (state.ids.has(id)) {
        ids.push(id);
      }
    }
  }

  if (ids.length > state.maxTiles) {
    state.layer.clearLayers();
    state.signature = null;

    if (name === "streets") {
      setStatus("Zoom in further to load measurements.");
    }

    return;
  }

  const signature = ids.sort().join("|");

  if (state.signature === signature) {
    return;
  }

  try {
    const results = await Promise.all(
      ids.map(async id => {
        if (state.cache.has(id)) {
          const cached = state.cache.get(id);

          state.cache.delete(id);
          state.cache.set(id, cached);

          return cached;
        }

        const response = await fetch(
          tileRoots[name] + id + ".geojson",
          { signal }
        );

        if (!response.ok) {
          throw new Error("Unable to load tile " + id);
        }

        const data = await response.json();

        if (!signal.aborted) {
          state.cache.set(id, data);

          while (state.cache.size > state.cacheLimit) {
            state.cache.delete(
              state.cache.keys().next().value
            );
          }
        }

        return data;
      })
    );

    if (
      request !== state.request ||
      signal.aborted ||
      !map.hasLayer(state.layer)
    ) {
      return;
    }

    const unique = new Map();

    for (const data of results) {
      for (const feature of data.features) {
        const properties = feature.properties || {};

        const id = name === "streets"
          ? properties.Object_ID
          : feature.id;

        const key = id == null
          ? JSON.stringify(feature)
          : String(id);

        unique.set(key, feature);
      }
    }

    state.layer.clearLayers();

    state.layer.addData({
      type: "FeatureCollection",
      features: [...unique.values()]
    });

    state.signature = signature;

    if (name === "streets") {
      if (unique.size > 0) {
        setStatus("Click a blue street or orange sidewalk transect.");
      } else {
        setStatus("No street records in this map area.");
      }
    }

    console.log(
      "Loaded " + name + ":",
      unique.size
    );

  } catch (error) {
    if (
      request !== state.request ||
      error.name === "AbortError"
    ) {
      return;
    }

    state.layer.clearLayers();
    state.signature = null;

    console.error(name + " tile error:", error);

    setStatus(
      "Unable to load " + name + ". Move the map to retry."
    );
  }
}

function loadStreetSegments() {
  streetLayer = L.geoJSON(null, {
    style: {
      color: "#1769b2",
      weight: 6,
      opacity: 0.9
    },

    bubblingMouseEvents: false,

    onEachFeature: function(feature, layer) {
      const p = feature.properties || {};

      const streetName = p.Street || "Unnamed Street";
      const segmentID = p.SegmentID ?? "N/A";
      const objectID = p.Object_ID ?? "N/A";
      const borough = p.borough || p.Borough || "NYC";

      const leftSidewalk = formatWidth(
        p.left_avg_width_ft
      );

      const rightSidewalk = formatWidth(
        p.right_avg_width_ft
      );

      const roadbed = formatWidth(p.roadbed_est_ft);
      const row = formatWidth(p.row_est_ft);

      const tooltipContent = createTextElement(
        "div",
        streetName
      );

      layer.bindTooltip(tooltipContent, {
        sticky: true
      });

      const popupContent = document.createElement("div");

      popupContent.append(
        createTextElement("strong", streetName),
        createTextElement("div", borough),
        createTextElement("div", "Object_ID: " + objectID),
        createTextElement("div", "SegmentID: " + segmentID),
        createTextElement("div", "Left Sidewalk Avg: " + leftSidewalk),
        createTextElement("div", "Right Sidewalk Avg: " + rightSidewalk),
        createTextElement("div", "Roadbed (est.): " + roadbed),
        createTextElement("div", "Right-of-Way (est.): " + row)
      );

      layer.bindPopup(popupContent);

      layer.on("click", function(event) {
        if (event.originalEvent) {
          L.DomEvent.stopPropagation(event.originalEvent);
        }

        selectedLocation = {
          name: streetName,
          borough: borough,
          sidewalk: "Select transect",
          roadbed: roadbed,
          row: row,
          note:
            "Object_ID: " + objectID +
            " | SegmentID: " + segmentID +
            " | Left sidewalk average: " + leftSidewalk +
            " | Right sidewalk average: " + rightSidewalk +
            " | Left transects: " + (p.left_transect_count ?? 0) +
            " | Right transects: " + (p.right_transect_count ?? 0) +
            " | Click an orange transect for its individual width. Roadbed and ROW are estimates."
        };

        updateMeasurements();

        streetLayer.resetStyle();

        if (transectLayer) {
          transectLayer.resetStyle();
        }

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

  registerTileLayer(
    "streets",
    streetLayer,
    12,
    250,
    64
  );
}

function findStreetProperties(objectID) {
  let result = null;

  if (!streetLayer) return result;

  streetLayer.eachLayer(function(layer) {
    const p = layer.feature.properties || {};

    if (String(p.Object_ID) === String(objectID)) {
      result = p;
    }
  });

  return result;
}

function loadSidewalkTransects() {
  transectLayer = L.geoJSON(null, {
    pane: "transectsPane",

    style: {
      color: "#e87917",
      weight: 3,
      opacity: 0.9
    },

    bubblingMouseEvents: false,

    onEachFeature: function(feature, layer) {
      const p = feature.properties || {};

      const widthText = formatWidth(p.width_ft);
      const objectID = p.Object_ID ?? "N/A";
      const segmentID = p.SegmentID ?? "N/A";
      const side = p.side || "Unknown";

      const tooltipContent = createTextElement(
        "span",
        "Sidewalk Transect: " + widthText
      );

      layer.bindTooltip(tooltipContent, {
        sticky: true
      });

      const popupContent = document.createElement("div");

      popupContent.append(
        createTextElement("strong", "Sidewalk Transect"),
        createTextElement("div", "Width: " + widthText),
        createTextElement("div", "Side: " + side),
        createTextElement("div", "Object_ID: " + objectID),
        createTextElement("div", "SegmentID: " + segmentID)
      );

      layer.bindPopup(popupContent);

      layer.on("click", function(event) {
        if (event.originalEvent) {
          L.DomEvent.stopPropagation(event.originalEvent);
        }

        const street = findStreetProperties(objectID);

        const borough =
          street?.borough ||
          street?.Borough ||
          p.borough ||
          p.Borough ||
          "New York City";

        const streetName =
          street?.Street || "Sidewalk Transect";

        selectedLocation = {
          name: streetName,
          borough: borough,
          sidewalk: widthText,
          roadbed: "N/A",
          row: "N/A",
          note:
            "Object_ID: " + objectID +
            " | SegmentID: " + segmentID +
            " | Side: " + side +
            " | Individual sidewalk transect width. Side is relative to the street centerline direction."
        };

        updateMeasurements();

        transectLayer.resetStyle();

        if (streetLayer) {
          streetLayer.resetStyle();
        }

        layer.setStyle({
          color: "#d9480f",
          weight: 6,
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

  layerControl.addOverlay(
    transectLayer,
    "Sidewalk Transects (Zoom 15+)"
  );

  registerTileLayer(
    "transects",
    transectLayer,
    15,
    30,
    20
  );
}

function loadSidewalkPolygons() {
  sidewalkLayer = L.geoJSON(null, {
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
    "Sidewalk Polygons (Zoom 18+)"
  );

  registerTileLayer(
    "polygons",
    sidewalkLayer,
    18,
    8,
    6
  );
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
  const input = document.getElementById("search");
  const query = input.value.trim();

  if (!query) {
    setStatus("Please enter a street name.");
    return;
  }

  if (!map) {
    setStatus("Open the Explore page first.");
    return;
  }

  if (streetLayer) {
    let foundLayer = null;

    streetLayer.eachLayer(function(layer) {
      if (foundLayer) return;

      const properties = layer.feature.properties || {};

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

      setStatus("Street found in the loaded GIS dataset.");

      return;
    }
  }

  setStatus("Searching NYC...");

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
      throw new Error("Search service unavailable.");
    }

    const results = await response.json();

    if (results.length === 0) {
      setStatus("No NYC location found. Try another street.");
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
      note: "Location found. Select a nearby blue street or orange sidewalk transect to view measurements."
    };

    updateMeasurements();

    map.setView([lat, lng], 17);

    if (searchMarker) {
      map.removeLayer(searchMarker);
    }

    searchMarker = L.marker([lat, lng]).addTo(map);

    searchMarker.bindPopup(
      createTextElement("div", result.display_name)
    ).openPopup();

    setStatus(
      "Location found. Click a blue street or orange sidewalk transect."
    );

  } catch (error) {
    console.error("Street search error:", error);
    setStatus("Search unavailable. Please try again.");
  }
}

document.getElementById("search")
  .addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
      searchStreet();
    }
  });

updateMeasurements();
