// ------------------ Sidebar Toggle (Bootstrap Offcanvas handles this now, no custom JS needed) ------------------

// ------------------ Status Management Modal Handler ------------------
const statusManagementModal = document.getElementById('statusManagementModal');
if (statusManagementModal) {
    statusManagementModal.addEventListener('show.bs.modal', event => {
        // Button that triggered the modal
        const button = event.relatedTarget;
        
        // Extract info from data-bs-* attributes
        const itemType = button.getAttribute('data-item-type');
        const itemId = button.getAttribute('data-item-id');
        const currentStatus = button.getAttribute('data-current-status');
        
        // Update the modal's content
        document.getElementById('itemTypeDisplay').textContent = itemType;
        document.getElementById('itemIdDisplay').textContent = itemId;
        document.getElementById('currentStatusDisplay').textContent = currentStatus;
        
        // Update the new status dropdown options
        const newStatusSelect = document.getElementById('newStatus');
        newStatusSelect.innerHTML = ''; // Clear existing options

        let options = [];
        if (itemType === 'Bus') {
            options = ['Active', 'Resting', 'Off Service'];
        } else if (itemType === 'Driver') {
            options = ['Driving', 'Off Duty', 'Sick Leave', 'Vacation'];
        }

        options.forEach(status => {
            const option = document.createElement('option');
            option.value = status;
            option.textContent = status;
            if (status === currentStatus) {
                // Pre-select the current status
                option.selected = true;
            }
            newStatusSelect.appendChild(option);
        });

        // Add a placeholder for the status saving function (not functional yet)
        document.getElementById('saveStatusBtn').onclick = () => {
             const selectedStatus = newStatusSelect.value;
             const note = document.getElementById('statusNote').value;
             alert(`PRETENDING TO SAVE:\nItem: ${itemType} ${itemId}\nNew Status: ${selectedStatus}\nNote: ${note || 'No Note'}`);
             
             // In a real application, you would make an AJAX call here to your server.
             
             // Hide the modal after "saving"
             const modal = bootstrap.Modal.getInstance(statusManagementModal);
             modal.hide();
        };

    });
}


// ------------------ Admin Map ------------------
if(document.getElementById("map")){
    var map = L.map('map').setView([35.8256, 10.63699], 11);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 20,
        attribution: '© OpenStreetMap'
    }).addTo(map);

    var stops = [
        { name: "Bab Bhar", coords: [35.82842, 10.63966] },
        { name: "Hammam Sousse", coords: [35.85881, 10.59818] },
        { name: "Sidi Bou Ali", coords: [35.95667, 10.47306] },
        { name: "Enfidha", coords: [36.07583, 10.43861] },
        { name: "Bohjar", coords: [35.7075, 10.7385] },
        { name: "Monastir", coords: [35.7775, 10.8262] }
    ];

    stops.forEach(stop => L.marker(stop.coords).addTo(map).bindPopup(stop.name));

    var route1 = [stops[0].coords, stops[1].coords, stops[2].coords, stops[3].coords];
    route1 = route1.concat([...route1].reverse());

    var route2 = [stops[0].coords, stops[4].coords, stops[5].coords];
    route2 = route2.concat([...route2].reverse());

    var busMarkers = [];
    var speed = 200; 

    function createBus(route, startIndex){
        // NOTE: Make sure you have an image named 'mybus.png' in an 'images' folder.
        let busIcon = L.icon({ iconUrl: 'images/mybus.png', iconSize: [40,40], iconAnchor: [20,20] });
        let marker = L.marker(route[startIndex], { icon: busIcon }).addTo(map);
        return { marker, route, index: startIndex, progress: 0 };
    }

    for(let i=0;i<4;i++) busMarkers.push(createBus(route1,i));
    for(let i=0;i<2;i++) busMarkers.push(createBus(route2,i));

    function moveAllBuses(){
        busMarkers.forEach(bus => {
            let start = bus.route[bus.index];
            let end = bus.route[(bus.index+1) % bus.route.length];
            let distance = map.distance(start, end);
            let stepTime = 50;
            let totalTime = (distance / speed) * 1000;
            let step = stepTime / totalTime;

            bus.progress += step;
            if(bus.progress >= 1){
                bus.index = (bus.index + 1) % bus.route.length;
                bus.progress = 0;
                start = bus.route[bus.index];
                end = bus.route[(bus.index+1) % bus.route.length];
            }

            let lat = start[0] + (end[0]-start[0]) * bus.progress;
            let lng = start[1] + (end[1]-start[1]) * bus.progress;
            bus.marker.setLatLng([lat, lng]);
        });

        requestAnimationFrame(moveAllBuses);
    }

    moveAllBuses();
}

// ------------------ Existing Button Alerts ------------------
document.getElementById("addBusBtn")?.addEventListener("click", function(){
    alert("Here you can add a new bus to a route.");
});

document.getElementById("viewBusesBtn")?.addEventListener("click", function(){
    alert("Here you can view all buses and edit them.");
});

document.getElementById("addRouteBtn")?.addEventListener("click", function(){
    alert("Here you can add a new route with stops.");
});

document.getElementById("viewRoutesBtn")?.addEventListener("click", function(){
    alert("Here you can view all routes and modify stops.");
});