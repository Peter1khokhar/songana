const mongoose = require ("mongoose")
const musicModel = require("../models/music.model")

const albumSchema = new mongoose.Schema({
    title:{
        type: String,
        required: true,
    },
    poster:{
        type: String,
        default: "",
    },
    musics:[{
        type: mongoose.Schema.ObjectId,
        ref: "music"
    }],
    artist:{
        type: mongoose.Schema.ObjectId,
        ref: "user",
        required: true,
    }
})


const albumModel = mongoose.model("album", albumSchema)


module.exports = albumModel; 