// Endpoints for the event controller — wiring only, logic lives in ../controllers/event.
import express from "express";
import { isAuthenticated, isSeller, isAdmin } from "../middleware/auth";
import { createEvent, getAllEvents, getAllEventsById, deleteShopEvent, updateShopEvent, adminAllEvents } from "../controllers/event";

const router = express.Router();

router.post("/create-event", createEvent);

router.get("/get-all-events", getAllEvents);

router.get("/get-all-events/:id", getAllEventsById);

router.delete("/delete-shop-event/:id", deleteShopEvent);

router.put("/update-shop-event/:id", isSeller, updateShopEvent);

router.get("/admin-all-events", isAuthenticated, isAdmin("Admin"), adminAllEvents);

export default router;
