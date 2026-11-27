"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripeapikey = exports.processPayment = void 0;
const stripe_1 = __importDefault(require("stripe"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2022-11-15",
});
exports.processPayment = (0, catchAsyncErrors_1.default)(async (req, res, _next) => {
    const myPayment = await stripe.paymentIntents.create({
        amount: req.body.amount,
        currency: "usd",
        metadata: {
            company: "Becodemy",
        },
    });
    res.status(200).json({
        success: true,
        client_secret: myPayment.client_secret,
    });
});
exports.stripeapikey = (0, catchAsyncErrors_1.default)(async (_req, res, _next) => {
    res.status(200).json({ stripeApikey: process.env.STRIPE_API_KEY });
});
