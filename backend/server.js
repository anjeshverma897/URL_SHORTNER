import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import urlRoutes from "./routes/url.js";
import { redirectToOriginal } from "./controllers/urlController.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/url-shortener";

// Path to the built frontend (from `npm run build` in /frontend).
// Set FRONTEND_DIST_PATH to override; defaults to ../frontend/dist so a
// single deploy of this repo can serve both API and UI.
const FRONTEND_DIST_PATH =
  process.env.FRONTEND_DIST_PATH || path.join(__dirname, "..", "frontend", "dist");
const serveFrontend = fs.existsSync(path.join(FRONTEND_DIST_PATH, "index.html"));

app.use(cors());
app.use(express.json());

// API routes
app.use("/api", urlRoutes);

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

if (serveFrontend) {
  // Serves index.html for "/" and hashed JS/CSS for "/assets/*".
  // Registered before the "/:code" route so real assets always win.
  app.use(express.static(FRONTEND_DIST_PATH));
}

// Redirect route must come after /api, /health, and static so it doesn't shadow them
app.get("/:code", redirectToOriginal);

app.use((req, res) => {
  if (serveFrontend && req.method === "GET") {
    // Let the React app's client-side router handle unknown GET paths
    // (e.g. a future /stats page) instead of returning raw JSON 404s.
    return res.sendFile(path.join(FRONTEND_DIST_PATH, "index.html"));
  }
  res.status(404).json({ error: "Not found" });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
