const mongoose = require ("mongoose")

// Reuse one connection: on serverless hosts the module stays warm between requests
let connection = null

function connectDB(){
    if (!connection) {
        connection = mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
            .then((m) => { console.log("database connected successfully"); return m })
            .catch((error) => {
                connection = null
                console.error("database error connection:", error.message)
                throw error
            })
    }
    return connection
}

module.exports = connectDB
