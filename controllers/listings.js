
const Listing = require("../models/listing");

// INDEX ROUTE
module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", { allListings });
};

// RENDER NEW LISTING FORM
module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

// SHOW LISTING ROUTE
module.exports.showListing = async (req, res) => {
    let { id } = req.params;

    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: {
                path: "author",
            },
        })
        .populate("owner");

    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }

    let mapCoordinates = null;

    try {
        const geometry = listing.geometry;

        let coordinates = geometry?.coordinates;

        // Support old latitude and longitude format
        if (
            (!Array.isArray(coordinates) || coordinates.length !== 2) &&
            geometry?.lat != null &&
            geometry?.lng != null
        ) {
            coordinates = [
                Number(geometry.lng),
                Number(geometry.lat),
            ];
        }

        // Validate coordinates
        const validCoordinates =
            Array.isArray(coordinates) &&
            coordinates.length === 2 &&
            coordinates.every(value =>
                Number.isFinite(Number(value))
            ) &&
            Math.abs(Number(coordinates[0])) <= 180 &&
            Math.abs(Number(coordinates[1])) <= 90;

        // Generate coordinates if missing or invalid
        if (!validCoordinates) {
            if (!process.env.MAPTILER_API_KEY) {
                console.error(
                    "MAPTILER_API_KEY is missing in environment variables."
                );
            } else {
                const searchQuery =
                    `${listing.location}, ${listing.country}`;

                const geoResponse = await fetch(
                    `https://api.maptiler.com/geocoding/${encodeURIComponent(searchQuery)}.json?key=${process.env.MAPTILER_API_KEY}&limit=1`
                );

                const geoData = await geoResponse.json();

                if (
                    geoResponse.ok &&
                    geoData.features &&
                    geoData.features.length > 0
                ) {
                    coordinates =
                        geoData.features[0].geometry.coordinates;

                    listing.geometry = {
                        type: "Point",
                        coordinates: coordinates,
                    };

                    await listing.save();

                    console.log(
                        "Coordinates generated and saved:",
                        {
                            title: listing.title,
                            coordinates,
                        }
                    );
                } else {
                    console.error("Geocoding failed:", geoData);
                    coordinates = null;
                }
            }
        } else if (
            !Array.isArray(geometry.coordinates) ||
            geometry.coordinates.length !== 2
        ) {
            // Convert old coordinates into GeoJSON format
            listing.geometry = {
                type: "Point",
                coordinates: coordinates,
            };

            await listing.save();
        }

        // Prepare coordinates for EJS
        if (
            Array.isArray(coordinates) &&
            coordinates.length === 2 &&
            coordinates.every(value =>
                Number.isFinite(Number(value))
            )
        ) {
            mapCoordinates = [
                Number(coordinates[0]),
                Number(coordinates[1]),
            ];
        }

        console.log("MAP DATA SENT TO EJS:", {
            title: listing.title,
            mapCoordinates,
        });

    } catch (error) {
        console.error(
            "Error while generating listing coordinates:",
            error
        );
    }

    res.render("listings/show.ejs", {
        listing,
        maptilerApiKey: process.env.MAPTILER_API_KEY,
        mapCoordinates,
    });
};

// CREATE LISTING ROUTE
module.exports.createListing = async (req, res) => {
    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;

    const searchQuery =
        `${newListing.location}, ${newListing.country}`;

    const geoResponse = await fetch(
        `https://api.maptiler.com/geocoding/${encodeURIComponent(searchQuery)}.json?key=${process.env.MAPTILER_API_KEY}&limit=1`
    );

    const geoData = await geoResponse.json();

    if (
        !geoResponse.ok ||
        !geoData.features ||
        geoData.features.length === 0
    ) {
        req.flash(
            "error",
            "Location not found. Please enter a valid location."
        );
        return res.redirect("/listings/new");
    }

    newListing.geometry = {
        type: "Point",
        coordinates: geoData.features[0].geometry.coordinates,
    };

    if (req.file) {
        const url = req.file.path;
        const filename = req.file.filename;
        newListing.image = { url, filename };
    }

    await newListing.save();

    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
};

// RENDER EDIT FORM
module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }

    let originalImageUrl = listing.image ? listing.image.url : "";

    originalImageUrl = originalImageUrl.replace(
        "/upload",
        "/upload/w_250"
    );

    res.render("listings/edit.ejs", {
        listing,
        originalImageUrl,
    });
};

// UPDATE LISTING ROUTE
module.exports.updateListing = async (req, res) => {
    let { id } = req.params;

    let listing = await Listing.findById(id);

    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }

    Object.assign(listing, req.body.listing);

    const searchQuery =
        `${listing.location}, ${listing.country}`;

    const geoResponse = await fetch(
        `https://api.maptiler.com/geocoding/${encodeURIComponent(searchQuery)}.json?key=${process.env.MAPTILER_API_KEY}&limit=1`
    );

    const geoData = await geoResponse.json();

    if (
        !geoResponse.ok ||
        !geoData.features ||
        geoData.features.length === 0
    ) {
        req.flash(
            "error",
            "Location not found. Please enter a valid location."
        );
        return res.redirect(`/listings/${id}/edit`);
    }

    listing.geometry = {
        type: "Point",
        coordinates: geoData.features[0].geometry.coordinates,
    };

    if (typeof req.file !== "undefined") {
        const url = req.file.path;
        const filename = req.file.filename;
        listing.image = { url, filename };
    }

    await listing.save();

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
};

// DELETE LISTING ROUTE
module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;

    await Listing.findByIdAndDelete(id);

    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
};
