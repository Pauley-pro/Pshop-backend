"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const errorMiddleware = (err, _req, res, 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
_next) => {
    let error = err;
    error.statusCode = error.statusCode || error.status || 500;
    error.message = error.message || "Internal server Error";
    if (error.type === "entity.too.large") {
        res.status(413).json({
            success: false,
            message: "The upload is too large. Product images are optimized automatically; remove an image or choose smaller files and try again.",
        });
        return;
    }
    if (error.name === "CastError") {
        const message = `Resources not found with this id.. Invalid ${error.path}`;
        error = new ErrorHandler_1.default(message, 400);
    }
    if (error.code === 11000) {
        const message = `Duplicate key ${Object.keys(error.keyValue ?? {})} Entered`;
        error = new ErrorHandler_1.default(message, 400);
    }
    if (error.name === "JsonWebTokenError") {
        error = new ErrorHandler_1.default(`Your url is invalid please try again letter`, 400);
    }
    if (error.name === "TokenExpiredError") {
        error = new ErrorHandler_1.default(`Your Url is expired please try again letter!`, 400);
    }
    res.status(error.statusCode ?? 500).json({
        success: false,
        message: error.message,
    });
};
exports.default = errorMiddleware;
