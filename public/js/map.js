
const mapElement = document.getElementById("map");

if (mapElement) {
    try {
        const maptilerApiKey = mapElement.dataset.maptilerKey;
        const rawCoordinates = JSON.parse(mapElement.dataset.coordinates);

        const listingTitle = mapElement.dataset.title;

        // Ensure coordinates are valid numbers
        if (!Array.isArray(rawCoordinates) || rawCoordinates.length !== 2) {
            throw new Error("Invalid coordinates format: " + JSON.stringify(rawCoordinates));
        }

        const longitude = Number(rawCoordinates[0]);
        const latitude = Number(rawCoordinates[1]);

        if (
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90
        ) {
            throw new Error("Invalid longitude/latitude: " + JSON.stringify(rawCoordinates));
        }

        // MapLibre requires [longitude, latitude]
        const coordinates = [longitude, latitude];

        if (!maptilerApiKey) {
            throw new Error("MapTiler API key is missing.");
        }

        const map = new maplibregl.Map({
            container: "map",
            style: `https://api.maptiler.com/maps/streets-v2/style.json?key=${maptilerApiKey}`,
            center: coordinates,
            zoom: 10
        });

        map.addControl(new maplibregl.NavigationControl());

        new maplibregl.Marker()
            .setLngLat(coordinates)
            .setPopup(
                new maplibregl.Popup().setText(listingTitle)
            )
            .addTo(map);

        map.on("error", (event) => {
            console.error("MapLibre error:", event.error);
        });

    } catch (error) {
        console.error("Wanderlust Map Error:", error);
    }
}
