"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdmin = exports.isSeller = exports.isAuthenticated = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_1 = __importDefault(require("../models/user"));
const shop_1 = __importDefault(require("../models/shop"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const catchAsyncErrors_1 = __importDefault(require("./catchAsyncErrors"));
exports.isAuthenticated = (0, catchAsyncErrors_1.default)(async (req, _res, next) => {
    const { token } = req.cookies;
    if (!token) {
        return next(new ErrorHandler_1.default("Please login to continue", 401));
    }
    const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET_KEY);
    req.user = await user_1.default.findById(decoded.id);
    next();
});
exports.isSeller = (0, catchAsyncErrors_1.default)(async (req, _res, next) => {
    const { seller_token } = req.cookies;
    if (!seller_token) {
        return next(new ErrorHandler_1.default("Please login to continue", 401));
    }
    const decoded = jsonwebtoken_1.default.verify(seller_token, process.env.JWT_SECRET_KEY);
    req.seller = await shop_1.default.findById(decoded.id);
    next();
});
const isAdmin = (...roles) => (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return next(new ErrorHandler_1.default(`${req.user?.role} can not access this resources!`, 403));
    }
    next();
};
exports.isAdmin = isAdmin;
