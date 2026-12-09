// Vercel serverless entry: every request is routed here (see vercel.json)
const app = require("../src/app")
const connectDB = require("../src/db/db")

module.exports = async (req, res) => {
    try {
        await connectDB()
    } catch (err) {
        res.statusCode = 503
        res.setHeader("Content-Type", "application/json")
        return res.end(JSON.stringify({ message: "database unavailable" }))
    }
    return app(req, res)
}
