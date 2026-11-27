// Endpoints for the message controller — wiring only, logic lives in ../controllers/message.
import express from "express";
import { createNewMessage, getAllMessages } from "../controllers/message";

const router = express.Router();

router.post("/create-new-message", createNewMessage);

router.get("/get-all-messages/:id", getAllMessages);

export default router;
