const express = require ("express");
const musicController = require("../controllers/music.controller")
const multer = require ("multer")
const authMiddleware = require("../middlwares/auth.middleware")


const upload = multer({storage: multer.memoryStorage()})

const router = express.Router();


const posterOnly = upload.single("poster")

router.post("/upload", authMiddleware.authArtist, upload.fields([{ name: "music", maxCount: 1 }, { name: "poster", maxCount: 1 }]), musicController.createMusic)

router.post("/album", authMiddleware.authArtist, posterOnly, musicController.createAlbum)

// replace the poster of a track / album the artist owns
router.patch("/:musicId/poster", authMiddleware.authArtist, posterOnly, musicController.updateMusicPoster)

router.patch("/albums/:albumId/poster", authMiddleware.authArtist, posterOnly, musicController.updateAlbumPoster)

router.get("/", authMiddleware.authUser, musicController.getAllMusics)

router.get("/albums", authMiddleware.authUser, musicController.getAllAlbums)

router.get("/albums/:albumId", authMiddleware.authUser, musicController.getAllbumById)



module.exports = router