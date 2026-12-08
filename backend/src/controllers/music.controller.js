const musicModel = require ("../models/music.model")
const jwt = require ("jsonwebtoken")
const {fileUpload, posterUpload} = require ("../services/storage.service")
const albumModel = require ("../models/album.model")

async function createMusic(req,res){

    const token = req.cookies.token;

    if(!token){
        return res.status(401).json({message : "unaurthorized hai ji"})
    }
    
    try{
        const decoded = jwt.verify(token,process.env.JWT_SECRET)

        if(decoded.role !== "artist"){

            return res.status(403).json({message : "you don't have access to create music"})

        }

    const {title} = req.body;
    const file = req.files?.music?.[0];
    const posterFile = req.files?.poster?.[0];

    if(!file){
        return res.status(400).json({message: "audio file is required"})
    }
    if(posterFile && !posterFile.mimetype.startsWith("image/")){
        return res.status(400).json({message: "poster must be an image"})
    }

    const result = await fileUpload(file.buffer.toString("base64"))
    const poster = posterFile ? await posterUpload(posterFile) : ""

    const music = await musicModel.create({
        uri: result.url,
        title,
        poster,
        artist: decoded.id,
    })

    res.status(201).json({
        message: "music created successfuly",
        music:{
            id: music._id,
            artist: music.artist,
            uri: music.uri,
            title: music.title,
            poster: music.poster,
        }
    })

    }catch (error){
        console.log(error)
        return res.status(401).json({message : "unaurthorized"})
    }

}

 /* ======== create album function ============*/

async function createAlbum(req,res){
    const token = req.cookies.token;

    if(!token){
        return res.status(401).json({message: "unaurthorized"})
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        if(decoded.role !== "artist"){
            return res.status(401).json({message: "you have not access to create album"})
        }

        const { title } = req.body;
        // musicIds arrives as a JSON string when the request is multipart (poster upload)
        let musicIds = req.body.musicIds;
        if (typeof musicIds === "string") {
            try { musicIds = JSON.parse(musicIds) } catch { musicIds = [musicIds] }
        }

        if(req.file && !req.file.mimetype.startsWith("image/")){
            return res.status(400).json({message: "poster must be an image"})
        }
        const poster = req.file ? await posterUpload(req.file) : ""

        const album = await albumModel.create({
            title,
            poster,
            artist: decoded.id,
            musics: musicIds,
        })

        res.status(201).json({
            message: "album created successfully",
            album:{
                id: album._id,
                title: album.title,
                poster: album.poster,
                musics: album.musics,
                artist: album.artist
            }
        })

    }catch (err){
        console.log(err);

        return res.status(401).json({message: "unaurthorized nnn"})
    }
}

 /* ======== get All Musics function ============*/

 async function getAllMusics(req, res){

    const musics = await musicModel.find().populate("artist", "username")

    res.status(200).json({
        message:"music fetched successfully",
        musics : musics,
    })
 }

async function getAllAlbums(req,res){

    const albums = await albumModel.find().populate("artist", "username email").populate({ path: "musics", populate: { path: "artist", select: "username" } })

    return res.status(200).json({message:"albums fetched successfully", albums:albums})
}

async function getAllbumById(req,res){

    const albumId = req.params.albumId;

    const album = await albumModel.findById(albumId).populate("artist", "username email").populate({ path: "musics", populate: { path: "artist", select: "username" } })

    return res.status(200).json({message:"album fetched successfully", album:album,})
}


/* ======== update poster functions ============*/

async function updatePoster(model, id, req, res, label){
    if(!req.file || !req.file.mimetype.startsWith("image/")){
        return res.status(400).json({message: "choose an image for the poster"})
    }
    try{
        const item = await model.findById(id)
        if(!item){
            return res.status(404).json({message: `${label} not found`})
        }
        if(String(item.artist) !== String(req.user.id)){
            return res.status(403).json({message: `you can only change posters of your own ${label}s`})
        }
        item.poster = await posterUpload(req.file)
        await item.save()
        return res.status(200).json({message: "poster updated", poster: item.poster})
    }catch(err){
        console.log(err)
        return res.status(500).json({message: "could not update poster"})
    }
}

async function updateMusicPoster(req,res){
    return updatePoster(musicModel, req.params.musicId, req, res, "track")
}

async function updateAlbumPoster(req,res){
    return updatePoster(albumModel, req.params.albumId, req, res, "album")
}

module.exports = {createMusic, createAlbum, getAllMusics, getAllAlbums, getAllbumById, updateMusicPoster, updateAlbumPoster}