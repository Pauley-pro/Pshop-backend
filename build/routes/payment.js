"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the payment controller — wiring only, logic lives in ../controllers/payment.
const express_1 = __importDefault(require("express"));
const payment_1 = require("../controllers/payment");
const router = express_1.default.Router();
router.post("/process", payment_1.processPayment);
router.get("/stripeapikey", payment_1.stripeapikey);
exports.default = router;
