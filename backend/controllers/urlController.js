import { customAlphabet } from "nanoid";
import validUrl from "valid-url";
import Url from "../models/Url.js";

const CODE_LENGTH = Number(process.env.CODE_LENGTH) || 7;
const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

// Unambiguous alphabet (no 0/O, 1/l/I confusion)
const nanoid = customAlphabet(
  "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz",
  CODE_LENGTH
);

const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;

// POST /api/shorten
export const createShortUrl = async (req, res) => {
  try {
    const { originalUrl, customAlias } = req.body;

    if (!originalUrl || typeof originalUrl !== "string") {
      return res.status(400).json({ error: "originalUrl is required" });
    }

    if (!validUrl.isWebUri(originalUrl)) {
      return res.status(400).json({
        error: "Please provide a valid URL, including http:// or https://",
      });
    }

    let shortCode;

    if (customAlias) {
      if (!ALIAS_REGEX.test(customAlias)) {
        return res.status(400).json({
          error:
            "Custom alias must be 3-20 characters: letters, numbers, hyphens, underscores only",
        });
      }
      const existing = await Url.findOne({ shortCode: customAlias });
      if (existing) {
        return res.status(409).json({ error: "That alias is already taken" });
      }
      shortCode = customAlias;
    } else {
      // Retry on the (very unlikely) chance of a collision
      let attempts = 0;
      do {
        shortCode = nanoid();
        attempts++;
      } while ((await Url.exists({ shortCode })) && attempts < 5);
    }

    const url = await Url.create({
      originalUrl,
      shortCode,
      customAlias: Boolean(customAlias),
    });

    return res.status(201).json({
      id: url._id,
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      shortUrl: `${BASE_URL}/${url.shortCode}`,
      clicks: url.clicks,
      createdAt: url.createdAt,
    });
  } catch (err) {
    console.error("createShortUrl error:", err.message);
    return res.status(500).json({ error: "Something went wrong on our end" });
  }
};

// GET /:code  -> redirect to original URL
export const redirectToOriginal = async (req, res) => {
  try {
    const { code } = req.params;
    const url = await Url.findOne({ shortCode: code });

    if (!url) {
      return res.status(404).json({ error: "Short link not found" });
    }

    if (url.expiresAt && url.expiresAt < new Date()) {
      return res.status(410).json({ error: "This short link has expired" });
    }

    url.clicks += 1;
    url.lastAccessed = new Date();
    await url.save();

    return res.redirect(url.originalUrl);
  } catch (err) {
    console.error("redirectToOriginal error:", err.message);
    return res.status(500).json({ error: "Something went wrong on our end" });
  }
};

// GET /api/urls -> list all, newest first
export const getAllUrls = async (req, res) => {
  try {
    const urls = await Url.find().sort({ createdAt: -1 }).limit(100);
    const shaped = urls.map((url) => ({
      id: url._id,
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      shortUrl: `${BASE_URL}/${url.shortCode}`,
      clicks: url.clicks,
      createdAt: url.createdAt,
    }));
    return res.json(shaped);
  } catch (err) {
    console.error("getAllUrls error:", err.message);
    return res.status(500).json({ error: "Something went wrong on our end" });
  }
};

// GET /api/urls/:code/stats
export const getUrlStats = async (req, res) => {
  try {
    const { code } = req.params;
    const url = await Url.findOne({ shortCode: code });
    if (!url) {
      return res.status(404).json({ error: "Short link not found" });
    }
    return res.json({
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      shortUrl: `${BASE_URL}/${url.shortCode}`,
      clicks: url.clicks,
      createdAt: url.createdAt,
      lastAccessed: url.lastAccessed,
    });
  } catch (err) {
    console.error("getUrlStats error:", err.message);
    return res.status(500).json({ error: "Something went wrong on our end" });
  }
};

// DELETE /api/urls/:code
export const deleteUrl = async (req, res) => {
  try {
    const { code } = req.params;
    const deleted = await Url.findOneAndDelete({ shortCode: code });
    if (!deleted) {
      return res.status(404).json({ error: "Short link not found" });
    }
    return res.json({ message: "Deleted" });
  } catch (err) {
    console.error("deleteUrl error:", err.message);
    return res.status(500).json({ error: "Something went wrong on our end" });
  }
};
