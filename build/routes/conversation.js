"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the conversation controller — wiring only, logic lives in ../controllers/conversation.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const conversation_1 = require("../controllers/conversation");
const router = express_1.default.Router();
router.post("/create-new-conversation", conversation_1.createNewConversation);
router.get("/get-all-conversation-seller/:id", auth_1.isSeller, conversation_1.getAllConversationSeller);
router.get("/get-all-conversation-user/:id", auth_1.isAuthenticated, conversation_1.getAllConversationUser);
router.put("/update-last-message/:id", conversation_1.updateLastMessage);
exports.default = router;
