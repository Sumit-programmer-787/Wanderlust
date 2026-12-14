const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?q=80&w=1770&auto=format&fit=crop";

const listingSchema = new Schema({
    title: {
        type: String,
        required: true,
    },
    description: String,
    image: {
        
        //     type: String,
        //     default: DEFAULT_IMAGE,
        //     set: (v) => (v === "" ? DEFAULT_IMAGE : v),
        // },
        url: String,
        filename: String,
    },
    price: {
        type: Number,
        required: true,
    },
    location: String,
    country: String,

    // Supports both old and new coordinate formats
    geometry: {
        type: {
            type: String,
            enum: ["Point"],
        },

        coordinates: {
            type: [Number],
            default: undefined,
        },

        // Existing MongoDB records
        lat: Number,
        lng: Number,
    },

    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review",
        },
    ],
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
});

listingSchema.post("findOneandDelete", async (listing) => {
    if (listing) {
        await Review.deleteMany({ _id: {$in: listing.reviews }});
    }
});

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
