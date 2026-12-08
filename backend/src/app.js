const express = require ("express");
const cookieParser = require ("cookie-parser")
const authRoutes = require("./routes/auth.routes")
const musicRoutes = require ("./routes/music.routes")
const cors = require("cors");

const app = express();

app.use(
    cors({
      // Next.js frontend URL(s); comma-separated list allowed in CLIENT_URL
      origin: (process.env.CLIENT_URL || "http://localhost:3000,http://localhost:3001").split(",").map((o) => o.trim()),
      credentials: true, // Cookies (JWT/Sessions) bhejne ke liye zaroori hai
    })
  );

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => res.json({ status: "ok", service: "songana-api" }));
app.use("/api/auth", authRoutes);
app.use("/api/music", musicRoutes);

module.exports = app