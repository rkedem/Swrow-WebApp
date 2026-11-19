

let map;
let demoMarker;
let searchMarker;
let selectedLocation;



const demoStreet = {
  name: "West 70th Street",
  borough: "Manhattan, NYC",
  latitude: 40.7765,
  longitude: -73.9805,
  sidewalk: "14.8 ft",
  roadbed: "N/A",
  row: "N/A",
  note: "Demonstration measurement only. Real GIS data not yet connected."
};


selectedLocation = { ...demoStreet };




function showPage(pageId) {

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  document.getElementById(pageId).classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  window.scrollTo(0, 0);

  if (pageId === "explore") {
    setTimeout(initializeMap, 100);
  }

  updateMeasurements();
}




function initializeMap() {

  if (!map) {

    map = L.map("map").setView(
      [40.7765, -73.9805],
      15
    );

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
      }
    ).addTo(map);

   

    demoMarker = L.marker([
      demoStreet.latitude,
      demoStreet.longitude
    ]).addTo(map);

    demoMarker.bindPopup(
      "West 70th Street<br>" +
      "Demo sidewalk width: 14.8 ft<br>" +
      "Click this marker to select."
    );

    demoMarker.on("click", function() {
      selectedLocation = { ...demoStreet };
      updateMeasurements();
    });

   

    map.on("click", function(event) {

      selectedLocation = {
        name: "Selected Map Location",
        borough: "NYC",
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
        sidewalk: "N/A",
        roadbed: "N/A",
        row: "N/A",
        note: "No verified measurements are available for this location."
      };

      updateMeasurements();

      document.getElementById("map-coordinates").textContent =
        event.latlng.lat.toFixed(5) + ", " +
        event.latlng.lng.toFixed(5);
    });
  }


  map.invalidateSize();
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
  const status = document.getElementById("search-status");

  if (!query) {
    status.textContent = "Please enter a street or location.";
    return;
  }



  if (/^(west\s*)?(70th|70)\s*(street|st)?$/i.test(query)) {

    selectedLocation = { ...demoStreet };
    updateMeasurements();

    map.setView(
      [demoStreet.latitude, demoStreet.longitude],
      16
    );

    demoMarker.openPopup();

    status.textContent = "Demonstration street selected.";
    return;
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
      throw new Error("Geocoding service unavailable");
    }

    const results = await response.json();

    if (results.length === 0) {
      status.textContent =
        "No matching NYC location found. Try a more specific street name.";
      return;
    }

    const result = results[0];

    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);

    selectedLocation = {
      name: query,
      borough: result.display_name,
      latitude: lat,
      longitude: lng,
      sidewalk: "N/A",
      roadbed: "N/A",
      row: "N/A",
      note: "Location found. GIS width measurements are not yet available."
    };

    updateMeasurements();

    map.setView([lat, lng], 16);

    if (searchMarker) {
      map.removeLayer(searchMarker);
    }

    searchMarker = L.marker([lat, lng]).addTo(map);

  
    searchMarker.bindPopup(
      document.createTextNode(result.display_name)
    ).openPopup();

    status.textContent =
      "Location found. No verified width measurements available.";

  } catch (error) {

    console.error("Search error:", error);

    status.textContent =
      "Search is unavailable right now. Please try again.";
  }
}




document.getElementById("search").addEventListener(
  "keydown",
  function(event) {

    if (event.key === "Enter") {
      searchStreet();
    }
  }
);




updateMeasurements();
