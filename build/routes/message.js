"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the message controller — wiring only, logic lives in ../controllers/message.
const express_1 = __importDefault(require("express"));
const message_1 = require("../controllers/message");
const router = express_1.default.Router();
router.post("/create-new-message", message_1.createNewMessage);
router.get("/get-all-messages/:id", message_1.getAllMessages);
exports.default = router;
