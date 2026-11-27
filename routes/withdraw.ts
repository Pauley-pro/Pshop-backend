// Endpoints for the withdraw controller — wiring only, logic lives in ../controllers/withdraw.
import express from "express";
import { isAuthenticated, isSeller, isAdmin } from "../middleware/auth";
import { createStripeOnboardingLink, createWithdrawRequest, getAllWithdrawRequest, getStripeAccountStatus, updateWithdrawRequest } from "../controllers/withdraw";

const router = express.Router();

router.post("/create-withdraw-request", isSeller, createWithdrawRequest);

router.post("/stripe/onboarding-link", isSeller, createStripeOnboardingLink);

router.get("/stripe/account-status", isSeller, getStripeAccountStatus);

router.get("/get-all-withdraw-request", isAuthenticated, isAdmin("Admin"), getAllWithdrawRequest);

router.put("/update-withdraw-request/:id", isAuthenticated, isAdmin("Admin"), updateWithdrawRequest);

export default router;
