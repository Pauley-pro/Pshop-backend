"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the event controller — wiring only, logic lives in ../controllers/event.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const event_1 = require("../controllers/event");
const router = express_1.default.Router();
router.post("/create-event", event_1.createEvent);
router.get("/get-all-events", event_1.getAllEvents);
router.get("/get-all-events/:id", event_1.getAllEventsById);
router.delete("/delete-shop-event/:id", event_1.deleteShopEvent);
router.put("/update-shop-event/:id", auth_1.isSeller, event_1.updateShopEvent);
router.get("/admin-all-events", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), event_1.adminAllEvents);
exports.default = router;
