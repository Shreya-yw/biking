// Map center for Bangalore
let map = L.map('map').setView([12.9716, 77.5946], 13); 

// Uncomment for San Ramon
// let map = L.map('map').setView([37.779, -121.984], 13);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19
}).addTo(map);

let rideCoords = [];
let ridePolyline = null;
let watchId = null;
let gpxLayer = null;

// Initialize localForage
localforage.config({
  name: 'bikeAppMVP',
  storeName: 'rides'
});

// Load GPX route
function loadGPXRoute(url) {
  if (gpxLayer) map.removeLayer(gpxLayer);

  gpxLayer = new L.GPX(url, {
    async: true,
    marker_options: {
      startIconUrl: 'https://leafletjs.com/examples/custom-icons/leaf-green.png',
      endIconUrl: 'https://leafletjs.com/examples/custom-icons/leaf-red.png',
      shadowUrl: 'https://leafletjs.com/examples/custom-icons/leaf-shadow.png'
    },
    polyline_options: { color: 'orange', weight: 5 }
  }).on('loaded', function(e) {
    map.fitBounds(e.target.getBounds());
  }).addTo(map);
}

// Load route from dropdown
document.getElementById('loadRoute').addEventListener('click', () => {
  const selectedRoute = document.getElementById('routeSelect').value;
  if (!selectedRoute) return alert('Please select a route');
  loadGPXRoute(selectedRoute);
});

// Load bike tips offline
async function loadTips() {
  try {
    const response = await fetch('tips/tips.json');
    const tips = await response.json();
    const list = document.getElementById('tipsList');
    tips.forEach(tip => {
      const li = document.createElement('li');
      li.textContent = tip;
      list.appendChild(li);
    });
  } catch (err) {
    console.error('Failed to load tips', err);
  }
}
loadTips();
currentMarker=NaN
// Start ride
document.getElementById('startRide').addEventListener('click', () => {
  rideCoords = [];
  if (ridePolyline) map.removeLayer(ridePolyline);

  if (navigator.geolocation) {
    watchId = navigator.geolocation.watchPosition(
  pos => {
    const latlng = [pos.coords.latitude, pos.coords.longitude];

    // Optional: remove previous marker
    if (currentMarker) map.removeLayer(currentMarker);
    currentMarker = L.marker(latlng, {title: "You"}).addTo(map);

    rideCoords.push(latlng);

    if (!ridePolyline) {
      ridePolyline = L.polyline([latlng], {color: 'blue'}).addTo(map);
    } else {
      ridePolyline.addLatLng(latlng);
    }

    map.panTo(latlng);
  },
  err => console.error(err),
  {
    enableHighAccuracy: true, // use GPS for precise location
    maximumAge: 1000,          // ignore positions older than 1s
    timeout: 5000               // give up after 5s if no fix
  }
);

  } else {
    alert('Geolocation not supported');
  }
});

// Stop ride
document.getElementById('stopRide').addEventListener('click', async () => {
  if (watchId) navigator.geolocation.clearWatch(watchId);
  const timestamp = new Date().toISOString();
  await localforage.setItem(timestamp, rideCoords);
  alert(`Ride saved with ${rideCoords.length} points!`);
});

// Show past rides
document.getElementById('showHistory').addEventListener('click', async () => {
  const keys = await localforage.keys();
  if (keys.length === 0) return alert('No saved rides');
  keys.forEach(async key => {
    const coords = await localforage.getItem(key);
    L.polyline(coords, {color: 'green'}).addTo(map);
  });
  alert(`${keys.length} ride(s) loaded`);
});

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js')
    .then(() => console.log('Service Worker Registered'))
    .catch(err => console.error(err));
}
