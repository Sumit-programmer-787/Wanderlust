require("dotenv").config();

const mongoose = require("mongoose");
const Listing = require("./models/listing.js");

async function fixCoordinates() {
    try {
        await mongoose.connect(process.env.ATLASDB_URL);
        console.log("Connected to MongoDB Atlas");

        console.log("Connected database:", mongoose.connection.name);
console.log("Collection:", Listing.collection.name);

const totalListings = await Listing.countDocuments({});
console.log("Total listings:", totalListings);

const emptyCoordinates = await Listing.countDocuments({
    "geometry.coordinates": []
});
console.log("Listings with empty coordinates:", emptyCoordinates);

        const listings = await Listing.find({
            $or: [
                { "geometry.coordinates": { $exists: false } },
                { "geometry.coordinates": { $size: 0 } }
            ]
        });

        console.log("Listings needing coordinates:", listings.length);

        for (let listing of listings) {
            const searchQuery = `${listing.location}, ${listing.country}`;

            const response = await fetch(
                `https://api.maptiler.com/geocoding/${encodeURIComponent(searchQuery)}.json?key=${process.env.MAPTILER_API_KEY}&limit=1`
            );

            const data = await response.json();

            if (
                response.ok &&
                data.features &&
                data.features.length > 0
            ) {
                listing.geometry = {
                    type: "Point",
                    coordinates: data.features[0].geometry.coordinates
                };

                await listing.save();

                console.log("Updated:", listing.title, listing.geometry.coordinates);
            } else {
                console.log("Location not found:", listing.title, searchQuery);
            }
        }

        console.log("Coordinate update completed!");

    } catch (error) {
        console.error("Error:", error);
    } finally {
        await mongoose.disconnect();
    }
}

fixCoordinates();
