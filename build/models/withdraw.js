"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Converted from Express JS — TypeScript (Mongoose).
const mongoose_1 = __importDefault(require("mongoose"));
const withdrawSchema = new mongoose_1.default.Schema({
    seller: {
        type: Object,
        required: true,
    },
    amount: {
        type: Number,
        required: true,
    },
    currency: {
        type: String,
        default: "usd",
    },
    method: {
        type: String,
        enum: ["bank", "stripe"],
        default: "bank",
    },
    destination: {
        type: Object,
        required: true,
    },
    status: {
        type: String,
        default: "Processing",
        enum: ["Processing", "Paying", "Refunding", "Failed", "succeed"],
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    updatedAt: {
        type: Date,
    },
    stripeTransferId: String,
});
const WithdrawModel = mongoose_1.default.model("Withdraw", withdrawSchema);
exports.default = WithdrawModel;
