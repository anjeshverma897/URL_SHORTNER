import express from "express";
import {
  createShortUrl,
  getAllUrls,
  getUrlStats,
  deleteUrl,
} from "../controllers/urlController.js";

const router = express.Router();

router.post("/shorten", createShortUrl);
router.get("/urls", getAllUrls);
router.get("/urls/:code/stats", getUrlStats);
router.delete("/urls/:code", deleteUrl);

export default router;
