const {ImageKit} = require("@imagekit/nodejs");



const imagekitClient = new ImageKit({
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
})

async function fileUpload(file, { folder = "sportify/music", prefix = "music" } = {}){
    const result = await imagekitClient.files.upload({
        file,
        fileName: prefix + "_" + Date.now(),
        folder,
    })
    
    return result
}

// Upload a poster image (multer file) and return its URL
async function posterUpload(file){
    const result = await fileUpload(file.buffer.toString("base64"), { folder: "sportify/posters", prefix: "poster" })
    return result.url
}

module.exports = {fileUpload, posterUpload}