
const mapElement = document.getElementById("map");

if (mapElement) {
    const maptilerApiKey = mapElement.dataset.maptilerKey;

    // Read coordinates from MongoDB geometry object
    const latitude = Number(mapElement.dataset.lat);
    const longitude = Number(mapElement.dataset.lng);

    const listingTitle = mapElement.dataset.title;

    // Validate coordinates
    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        console.error("Invalid listing coordinates:", {
            latitude,
            longitude
        });
    } else if (!maptilerApiKey) {
        console.error("MapTiler API key is missing.");
    } else if (typeof maplibregl === "undefined") {
        console.error("MapLibre GL JS is not loaded.");
    } else {

        // MapLibre expects [longitude, latitude]
        const coordinates = [longitude, latitude];

        const map = new maplibregl.Map({
            container: "map",
            style: `https://api.maptiler.com/maps/streets-v2/style.json?key=${maptilerApiKey}`,
            center: coordinates,
            zoom: 10
        });

        map.addControl(
            new maplibregl.NavigationControl()
        );

        new maplibregl.Marker()
            .setLngLat(coordinates)
            .setPopup(
                new maplibregl.Popup().setText(listingTitle)
            )
            .addTo(map);

        map.on("error", (event) => {
            console.error("MapLibre error:", event.error);
        });
    }
}
