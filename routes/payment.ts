// Endpoints for the payment controller — wiring only, logic lives in ../controllers/payment.
import express from "express";
import { processPayment, stripeapikey } from "../controllers/payment";

const router = express.Router();

router.post("/process", processPayment);

router.get("/stripeapikey", stripeapikey);

export default router;
