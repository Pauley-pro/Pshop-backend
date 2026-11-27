// Endpoints for the conversation controller — wiring only, logic lives in ../controllers/conversation.
import express from "express";
import { isAuthenticated, isSeller } from "../middleware/auth";
import { createNewConversation, getAllConversationSeller, getAllConversationUser, updateLastMessage } from "../controllers/conversation";

const router = express.Router();

router.post("/create-new-conversation", createNewConversation);

router.get("/get-all-conversation-seller/:id", isSeller, getAllConversationSeller);

router.get("/get-all-conversation-user/:id", isAuthenticated, getAllConversationUser);

router.put("/update-last-message/:id", updateLastMessage);

export default router;
