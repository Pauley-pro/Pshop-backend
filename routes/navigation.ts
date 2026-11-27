import express from "express";
import { headerNavigation } from "../constants/headerNavigation";

const router = express.Router();

router.get("/header", (_req, res) => {
  res.status(200).json({
    success: true,
    items: headerNavigation,
  });
});

export default router;
