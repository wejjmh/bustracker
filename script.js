// ------------------ Dropdowns ------------------
const stopsList = [
    "Bab Bhar", "Hammam Sousse", "Sidi Bou Ali", "Enfidha", "Bohjar",
    "Monastir", "Sousse Ville", "Kairouan", "Mahdia" // Added more stops
];

function populateFromStops(){
    const fromSelect = document.getElementById("fromStop");
    fromSelect.innerHTML = "";
    // Add a default "Select a stop" option
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select starting stop";
    defaultOption.disabled = true;
    defaultOption.selected = true;
    fromSelect.appendChild(defaultOption);

    stopsList.forEach(stop => {
        const option = document.createElement("option");
        option.value = stop;
        option.textContent = stop;
        fromSelect.appendChild(option);
    });
}

function updateToStops(){
    const from = document.getElementById("fromStop").value;
    const toSelect = document.getElementById("toStop");
    toSelect.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select destination";
    defaultOption.disabled = true;
    defaultOption.selected = true;
    toSelect.appendChild(defaultOption);

    stopsList.forEach(stop => {
        if(stop !== from){
            const option = document.createElement("option");
            option.value = stop;
            option.textContent = stop;
            toSelect.appendChild(option);
        }
    });
}

populateFromStops();
updateToStops(); // Call once initially

// Event listener for "From" stop change
document.getElementById("fromStop").addEventListener("change", updateToStops);

// ------------------ Map & Stops ------------------
var map = L.map('map').setView([35.8256, 10.63699], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 20,
    attribution: '© OpenStreetMap'
}).addTo(map);

// Updated stops with realistic coordinates for Tunisia (example)
var stops = [
    { name: "Bab Bhar (Sousse)", coords: [35.82842, 10.63966] },
    { name: "Hammam Sousse Centre", coords: [35.85881, 10.59818] },
    { name: "Sidi Bou Ali", coords: [35.95667, 10.47306] },
    { name: "Enfidha", coords: [36.07583, 10.43861] },
    { name: "Bohjar", coords: [35.7075, 10.7385] },
    { name: "Monastir Centre", coords: [35.7775, 10.8262] },
    { name: "Sousse Ville", coords: [35.8286, 10.6406] }, // Example, near Bab Bhar
    { name: "Kairouan Centre", coords: [35.6806, 10.0963] },
    { name: "Mahdia Centre", coords: [35.5034, 11.0589] }
];

stops.forEach(stop => L.marker(stop.coords).addTo(map).bindPopup(stop.name));

// ------------------ Routes (updated with new stops) ------------------
var route1 = [stops[0].coords, stops[1].coords, stops[2].coords, stops[3].coords]; // Sousse to Enfidha
route1 = route1.concat([...route1].reverse()); // Make it bidirectional for simulation

var route2 = [stops[0].coords, stops[4].coords, stops[5].coords]; // Sousse to Monastir
route2 = route2.concat([...route2].reverse());

var route3 = [stops[6].coords, stops[7].coords]; // Sousse to Kairouan
route3 = route3.concat([...route3].reverse());

var route4 = [stops[5].coords, stops[8].coords]; // Monastir to Mahdia
route4 = route4.concat([...route4].reverse());

// ------------------ Buses ------------------
var busMarkers = [];
var speed = 10; // meters/sec (more realistic speed for simulation)

function createBus(route, busId, startIndex){
    let busIcon = L.icon({ iconUrl: 'images/mybus.png', iconSize: [40,40], iconAnchor: [20,20] });
    let marker = L.marker(route[startIndex], { icon: busIcon }).addTo(map)
                    .bindPopup(`Bus ID: ${busId}<br>Route: ${route === route1 ? "Sousse-Enfidha" : route === route2 ? "Sousse-Monastir" : route === route3 ? "Sousse-Kairouan" : "Monastir-Mahdia"}`);
    return { marker, route, index: startIndex, progress: 0, alerted: false, id: busId };
}

// 6 buses total for simulation (can be expanded)
busMarkers.push(createBus(route1, "STS-101", 0));
busMarkers.push(createBus(route1, "STS-102", 2));
busMarkers.push(createBus(route2, "STS-201", 0));
busMarkers.push(createBus(route2, "STS-202", 1));
busMarkers.push(createBus(route3, "STS-301", 0));
busMarkers.push(createBus(route4, "STS-401", 0));


// ------------------ Smooth Movement ------------------
function moveAllBuses(){
    busMarkers.forEach(bus=>{
        let start=bus.route[bus.index];
        let end=bus.route[(bus.index+1)%bus.route.length];
        let distance=map.distance(start,end);
        let stepTime=200; // Update every 200ms
        let totalTime=(distance/speed)*1000;
        let step=stepTime/totalTime;

        bus.progress += step;
        if(bus.progress>=1){
            bus.index=(bus.index+1)%bus.route.length;
            bus.progress=0;
            start=bus.route[bus.index];
            end=bus.route[(bus.index+1)%bus.route.length];
        }

        let lat=start[0]+(end[0]-start[0])*bus.progress;
        let lng=start[1]+(end[1]-start[1])*bus.progress;
        bus.marker.setLatLng([lat,lng]);
    });

    requestAnimationFrame(moveAllBuses);
}
moveAllBuses();

// Helper to format seconds into Mins:Secs
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes > 0) {
        return `${minutes} min ${remainingSeconds} sec`;
    }
    return `${remainingSeconds} sec`;
}

// ------------------ Ride Selection ------------------
let selectedBus=null;
let countdownInterval=null;
const normalSize=[40,40], selectedSize=[60,60], normalAnchor=[20,20], selectedAnchor=[30,30];

window.findBus = function(){
    const from = document.getElementById("fromStop").value;
    const to = document.getElementById("toStop").value;

    if (!from || !to) {
        document.getElementById("infoPanel").innerHTML="<p class='text-danger'>Please select both 'From' and 'To' stops.</p>";
        return;
    }

    let fromStop = stops.find(s=>s.name===from);
    let toStop = stops.find(s=>s.name===to);

    // Reset all bus opacities and icon sizes
    busMarkers.forEach(bus => {
        bus.marker.setOpacity(1);
        bus.marker.setIcon(L.icon({ iconUrl:'images/mybus.png', iconSize:normalSize, iconAnchor:normalAnchor }));
    });
    selectedBus = null;
    if (countdownInterval) clearInterval(countdownInterval);


    let candidateBuses = busMarkers.filter(bus=>{
        let route = bus.route;
        // Check if both stops exist on the bus's simulated route
        let fromIndex = route.findIndex(c=>Math.abs(c[0]-fromStop.coords[0])<0.0005 && Math.abs(c[1]-fromStop.coords[1])<0.0005);
        let toIndex = route.findIndex(c=>Math.abs(c[0]-toStop.coords[0])<0.0005 && Math.abs(c[1]-toStop.coords[1])<0.0005);
        
        if(fromIndex === -1 || toIndex === -1) return false; // One or both stops not on this route

        // Simple logic for now: bus must be "before" or at the 'from' stop in its current loop direction
        // In a real app, this is much more complex with route directions and turns
        let busCurrentRoutePointIndex = bus.route.findIndex(c => c[0] === bus.marker.getLatLng().lat && c[1] === bus.marker.getLatLng().lng);
        if (busCurrentRoutePointIndex === -1) busCurrentRoutePointIndex = bus.index; // Fallback to current segment start

        return (fromIndex >= busCurrentRoutePointIndex && toIndex > fromIndex) || (fromIndex < busCurrentRoutePointIndex && toIndex > fromIndex); // Simplified: assumes bus is on the right path segment
    });


    if(candidateBuses.length===0){
        document.getElementById("infoPanel").innerHTML="<p>No buses currently serving this route from your 'From' stop to 'To' stop.</p>";
        busMarkers.forEach(bus=>bus.marker.setOpacity(1)); // Show all buses again
        return;
    }

    busMarkers.forEach(bus=>bus.marker.setOpacity(candidateBuses.includes(bus)?1:0.3)); // Dim irrelevant buses

    document.getElementById("rideInfo").innerHTML=`
        <div class="alert alert-info rounded-custom">
            <p class="mb-1"><b>Your Journey:</b> ${from} → ${to}</p>
            <p class="mb-0">Click on a bus on the map to see its ETA to <span class="fw-bold">${from}</span>.</p>
        </div>
    `;

    candidateBuses.forEach(bus=>{
        bus.marker.off('click'); // Remove previous listeners
        bus.marker.on('click',()=>{
            if(selectedBus && selectedBus !== bus){
                selectedBus.marker.setIcon(L.icon({ iconUrl:'images/mybus.png', iconSize:normalSize, iconAnchor:normalAnchor }));
            }
            selectedBus=bus;
            bus.marker.setIcon(L.icon({ iconUrl:'images/mybus.png', iconSize:selectedSize, iconAnchor:selectedAnchor }));

            if(countdownInterval) clearInterval(countdownInterval);
            selectedBus.alerted=false;

            countdownInterval=setInterval(()=>{
                if(!selectedBus) return;
                let latlng=selectedBus.marker.getLatLng();
                let distanceToStop=map.distance([latlng.lat, latlng.lng], fromStop.coords);
                let eta=Math.ceil(distanceToStop/speed);

                document.getElementById("infoPanel").innerHTML=`
                    <p class="mb-1"><b>Bus ${selectedBus.id} ETA to ${from}:</b> <span id="countdown" class="fw-bold">${formatTime(eta)}</span></p>
                    <p class="text-muted small mb-0">Will reach ${to} after ${from}.</p>
                `;

                if(distanceToStop<50 && !selectedBus.alerted){ // Alert when 50 meters away
                    selectedBus.alerted=true;
                    // Use Bootstrap Toast for a less intrusive notification
                    const toast = new bootstrap.Toast(document.getElementById('busArrivalToast'));
                    document.getElementById('busArrivalToastBody').innerHTML = `🚍 Bus **${selectedBus.id}** is approaching **${from}**!`;
                    toast.show();
                }
            },1000); // Update ETA every second
        });
    });
};

// ------------------ Deselect on map click ------------------
map.on('click', function(e){
    // Check if the click was not on a bus marker
    if (!e.originalEvent.target.classList.contains('leaflet-marker-icon')) {
        if(selectedBus){
            selectedBus.marker.setIcon(L.icon({ iconUrl:'images/mybus.png', iconSize:normalSize, iconAnchor:normalAnchor }));
            selectedBus=null;
            if(countdownInterval) clearInterval(countdownInterval);
            document.getElementById("infoPanel").innerHTML="<p class='text-muted'>Select a bus to see its ETA.</p>";
            // Reset opacity of all buses
            busMarkers.forEach(bus => bus.marker.setOpacity(1));
        }
    }
});

// Bootstrap Toast for Notifications (add this HTML to index.html, near the end of body)
/*
<div class="toast-container position-fixed bottom-0 end-0 p-3">
    <div id="busArrivalToast" class="toast" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="toast-header bg-primary-custom text-white">
            <strong class="me-auto">BusTracker Notification</strong>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
        <div class="toast-body" id="busArrivalToastBody">
            Bus is approaching your stop!
        </div>
    </div>
</div>
*/


// ------------------ Route Cards ------------------
const busRoutes = [
    { line: "Line Hammam Sousse", from: "Bab Bhar", to: "Enfidha", stops: ["Bab Bhar (Sousse)", "Hammam Sousse Centre", "Sidi Bou Ali", "Enfidha"] },
    { line: "Line Monastir", from: "Bab Bhar", to: "Monastir", stops: ["Bab Bhar (Sousse)", "Bohjar", "Monastir Centre"] },
    { line: "Line Kairouan", from: "Sousse Ville", to: "Kairouan", stops: ["Sousse Ville", "Kairouan Centre"] },
    { line: "Line Mahdia", from: "Monastir", to: "Mahdia", stops: ["Monastir Centre", "Mahdia Centre"] },
    { line: "Line Msaken", from: "Sousse Ville", to: "Msaken", stops: ["Sousse Ville", "M'saken Central", "M'saken Gare"] }, // Example new route
    { line: "Line Akouda", from: "Hammam Sousse", to: "Akouda", stops: ["Hammam Sousse Centre", "Akouda Beach", "Akouda Centre"] } // Example new route
];

let visibleRoutes = 3; // Show first 3 initially

function renderRoutes() {
    const grid = document.getElementById("routesGrid");
    grid.innerHTML = "";
    
    busRoutes.slice(0, visibleRoutes).forEach(route => {
        const col = document.createElement("div");
        col.className = "col-md-4 col-sm-6";
        col.innerHTML = `
            <div class="route-card p-3 h-100 rounded-custom">
                <h5>${route.line}</h5>
                <p><strong>From:</strong> ${route.from}</p>
                <p><strong>To:</strong> ${route.to}</p>
                <p><strong>Stops:</strong> ${route.stops.join(" → ")}</p>
            </div>
        `;
        grid.appendChild(col);
    });

    // Hide button if all routes are visible
    if (visibleRoutes >= busRoutes.length) {
        document.getElementById("showMoreBtn").style.display = "none";
    } else {
        document.getElementById("showMoreBtn").style.display = "block"; // Ensure it's visible if more routes exist
    }
}

document.getElementById("showMoreBtn").addEventListener("click", () => {
    visibleRoutes += 3; // Load 3 more at a time
    renderRoutes();
});

// Initial render
renderRoutes();


// ------------------ Price List ------------------
const ticketPrices = [
    { destination: "Sousse (Bab Bhar) - Hammam Sousse", price: "0.800" },
    { destination: "Sousse (Bab Bhar) - Monastir", price: "1.500" },
    { destination: "Sousse (Bab Bhar) - Enfidha", price: "2.200" },
    { destination: "Sousse (Bab Bhar) - Kairouan", price: "3.500" },
    { destination: "Monastir - Mahdia", price: "1.800" },
    { destination: "Sousse (Ville) - Msaken", price: "1.000" },
    { destination: "Hammam Sousse - Akouda", price: "0.700" }
];

function populatePriceList() {
    const tableBody = document.getElementById("priceListTableBody");
    if (tableBody) { // Check if the element exists
        tableBody.innerHTML = "";
        ticketPrices.forEach(item => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${item.destination}</td>
                <td>${item.price} TND</td>
            `;
            tableBody.appendChild(row);
        });
    }
}

populatePriceList(); // Call on page load

// Admin login credentials (for prototype/testing)
const adminCredentials = {
    username: "admin",
    password: "admin123"
};

// Handle admin login
document.getElementById("adminLoginForm").addEventListener("submit", function(e){
    e.preventDefault();
    const user = document.getElementById("adminUser").value;
    const pass = document.getElementById("adminPass").value;

    if(user === adminCredentials.username && pass === adminCredentials.password){
        // Success: redirect to admin dashboard
        window.location.href = "admin.html";
    } else {
        // Show error
        const errorDiv = document.getElementById("loginError");
        errorDiv.style.display = "block";
    }
});