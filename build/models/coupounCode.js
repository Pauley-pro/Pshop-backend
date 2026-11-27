"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Converted from Express JS — TypeScript (Mongoose).
const mongoose_1 = __importDefault(require("mongoose"));
const coupounCodeSchema = new mongoose_1.default.Schema({
    name: {
        type: String,
        required: [true, "Please enter your coupoun code name!"],
        unique: true,
    },
    value: {
        type: Number,
        required: true,
    },
    minAmount: {
        type: Number,
    },
    maxAmount: {
        type: Number,
    },
    shopId: {
        type: String,
        required: true,
    },
    selectedProduct: {
        type: String,
    },
    createdAt: {
        type: Date,
        default: Date.now(),
    }
});
const CoupounCodeModel = mongoose_1.default.model("CoupounCode", coupounCodeSchema);
exports.default = CoupounCodeModel;
