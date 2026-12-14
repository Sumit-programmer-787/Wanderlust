
const initializeMap = () => {
    const mapElement = document.getElementById("map");

    if (!mapElement) {
        console.log("Map element not found.");
        return;
    }

    const maptilerApiKey = mapElement.dataset.maptilerKey;
    const latitude = Number(mapElement.dataset.lat);
    const longitude = Number(mapElement.dataset.lng);
    const listingTitle = mapElement.dataset.title;

    // Validate coordinates
    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
    ) {
        console.error("Invalid listing coordinates:", {
            latitude,
            longitude,
        });
        return;
    }

    // Check API key
    if (!maptilerApiKey) {
        console.error("MapTiler API key is missing.");
        return;
    }

    // Check MapLibre library
    if (typeof maplibregl === "undefined") {
        console.error("MapLibre GL JS is not loaded.");
        return;
    }

    // MapLibre requires [longitude, latitude]
    const coordinates = [longitude, latitude];

    try {
        const map = new maplibregl.Map({
            container: mapElement,
            style: `https://api.maptiler.com/maps/streets-v2/style.json?key=${maptilerApiKey}`,
            center: coordinates,
            zoom: 10,
        });

        map.addControl(new maplibregl.NavigationControl());

        const marker = new maplibregl.Marker()
            .setLngLat(coordinates)
            .setPopup(
                new maplibregl.Popup().setText(listingTitle)
            )
            .addTo(map);

        map.on("load", () => {
            map.resize();
            console.log("Map loaded successfully.");
        });

        map.on("error", (event) => {
            console.error("MapLibre error:", event.error);
        });

    } catch (error) {
        console.error("Map initialization failed:", error);
    }
};

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeMap);
} else {
    initializeMap();
}
