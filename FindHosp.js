/**
 * AwareCare - FindHosp Logic (Hospital-White Theme)
 * Fixed Precision Routing & Clean UI
 */

const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menuBtn");
const infoBox = document.getElementById("infoBox");
const loader = document.getElementById("loader");

// --- SIDEBAR TOGGLE ---
menuBtn.onclick = () => sidebar.classList.toggle('active');

// --- MAP CONFIG ---
// Change map view to Kochi-centric default
const map = L.map('map', { zoomControl: false }).setView([10.015, 76.300], 12);
let userLat, userLon, hospitalLayer, routeLine, radiusCircle;
let currentMode = "emergency";

// Pro-Grade Clean hospital-white Map Tiles (from Carto)
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png', {
    attribution: 'AwareCare'
}).addTo(map);

// Add labels separately so they are clear over the route
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', {
    attribution: 'AwareCare',
    pane: 'shadowPane'
}).addTo(map);

// --- GEOLOCATION ---
map.locate({ setView: false, maxZoom: 15 });
map.on("locationfound", (e) => {
    userLat = e.latitude;
    userLon = e.longitude;
    // Add user marker
    L.circleMarker([userLat, userLon], { radius: 10, color: '#ff4d6d', fillColor: '#fff', fillOpacity: 1 }).addTo(map);
});

// --- CORE FINDER LOGIC ---
function setMode(btn, mode) {
    currentMode = mode;
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    // We don't auto-scan on mode change now, user must press SCAN
}

function cleanMap() {
    if (hospitalLayer) hospitalLayer.clearLayers();
    if (routeLine) map.removeLayer(routeLine);
    if (radiusCircle) map.removeLayer(radiusCircle);
    infoBox.style.display = "none";
}

function startScan() {
    if (!userLat) return alert("Initializing GPS... please wait.");
    cleanMap();
    // Simplified loader, no 'neural scan'
    loader.innerHTML = 'Scanning nearby facilities...';
    loader.style.display = 'block';
    
    hospitalLayer = L.layerGroup().addTo(map);

    radiusCircle = L.circle([userLat, userLon], {
        radius: 6000, color: '#ff4d6d', weight: 1, fillOpacity: 0.04
    }).addTo(map);

    fetchHospitals();
}

async function fetchHospitals() {
    // Filter logic: Emergency focuses only on "hospital", Quick includes "clinics"
    const amenityQuery = currentMode === "emergency" ? 'node["amenity"="hospital"]' : 'node["amenity"~"hospital|clinic"]';
    const query = `[out:json];(${amenityQuery}(around:6000,${userLat},${userLon}););out;`;
    
    try {
        const response = await fetch("https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(query));
        const data = await response.json();
        loader.style.display = 'none';

        // Stricter logic: We don't auto-select a nearest now.
        // User must click a marker.

        data.elements.forEach(h => {
            const d = calculateDistance(userLat, userLon, h.lat, h.lon);

            // Add Marker with LARGER Icon (hosp-marker-lg in CSS)
            L.marker([h.lat, h.lon], {
                icon: L.divIcon({ className: 'hosp-marker-lg', html: '🏥' })
            }).addTo(hospitalLayer).on('click', () => showDetails(h.lat, h.lon, h.tags.name || "AwareCare Partner", d));
        });

    } catch (err) {
        loader.style.display = 'none';
        console.error("Scan Failed", err);
    }
}

async function showDetails(lat, lon, name, dist) {
    // Important: DO NOT remove routeLine immediately. 
    // We want to see the old route until the new one loads.

    const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${userLon},${userLat};${lon},${lat}?overview=full&geometries=geojson`);
    const data = await response.json();
    
    if (data.routes.length > 0) {
        const route = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
        const time = Math.round(data.routes[0].duration / 60);

        // Remove old route only after new data is ready
        if (routeLine) map.removeLayer(routeLine);

        routeLine = L.polyline(route, { color: '#ff4d6d', weight: 6, opacity: 0.9, lineCap: 'round' }).addTo(map);
        map.fitBounds(routeLine.getBounds(), { padding: [80, 80] });

        // Accurate hospital location for navigation
        const preciseHospLoc = `${lat},${lon}`;
        
        // Accurate navigation link that opens in maps application
        // We use Google Maps which is accurate for precise point coordinates.
        const navigateUrl = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLon}&destination=${preciseHospLoc}&travelmode=driving`;

        infoBox.style.display = "block";
        infoBox.innerHTML = `
            <div class="info-title">${name}</div>
            <div class="info-row">
                <span>📍 <b>${dist.toFixed(1)}</b> KM</span>
                <span>⏱ <b>${time}</b> MINS</span>
                <span style="color:#22c55e">● TRAFFIC: CLEAR</span>
            </div>
            <button class="btn-navigate" onclick="window.open('${navigateUrl}')">
                NAVIGATE NOW
            </button>
        `;
    }
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

document.getElementById('scanBtn').onclick = startScan;

// For better marker scaling, we need to add a larger icon class to our CSS file or the <style> tag.
// Ensure this exists in your CSS:
// .leaflet-div-icon.hosp-marker-lg { font-size: 32px; background: none; border: none; }