"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const connectDatabase = () => {
    const dbUrl = process.env.DB_URL;
    mongoose_1.default
        .connect(dbUrl)
        .then((data) => {
        console.log(`mongodb connected with server: ${data.connection.host}`);
    })
        .catch((err) => {
        console.error(`mongodb connection error: ${err.message}`);
    });
};
exports.default = connectDatabase;
