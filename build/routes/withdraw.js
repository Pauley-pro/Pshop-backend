"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the withdraw controller — wiring only, logic lives in ../controllers/withdraw.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const withdraw_1 = require("../controllers/withdraw");
const router = express_1.default.Router();
router.post("/create-withdraw-request", auth_1.isSeller, withdraw_1.createWithdrawRequest);
router.post("/stripe/onboarding-link", auth_1.isSeller, withdraw_1.createStripeOnboardingLink);
router.get("/stripe/account-status", auth_1.isSeller, withdraw_1.getStripeAccountStatus);
router.get("/get-all-withdraw-request", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), withdraw_1.getAllWithdrawRequest);
router.put("/update-withdraw-request/:id", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), withdraw_1.updateWithdrawRequest);
exports.default = router;
