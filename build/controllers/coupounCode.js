"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCouponValue = exports.deleteCoupon = exports.getCoupon = exports.updateCouponCode = exports.createCouponCode = void 0;
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const coupounCode_1 = __importDefault(require("../models/coupounCode"));
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const validateCouponInput = (body, next) => {
    const name = String(body.name || "").trim().toUpperCase();
    const value = Number(body.value);
    const minAmount = body.minAmount === "" || body.minAmount == null ? null : Number(body.minAmount);
    const maxAmount = body.maxAmount === "" || body.maxAmount == null ? null : Number(body.maxAmount);
    const selectedProduct = String(body.selectedProduct ?? body.selectedProducts ?? "").trim() || null;
    if (!name || name.length > 60) {
        next(new ErrorHandler_1.default("Coupon code must be between 1 and 60 characters.", 400));
        return null;
    }
    if (!Number.isFinite(value) || value <= 0 || value > 100) {
        next(new ErrorHandler_1.default("Discount must be greater than 0 and no more than 100%.", 400));
        return null;
    }
    if (minAmount !== null && (!Number.isFinite(minAmount) || minAmount < 0)) {
        next(new ErrorHandler_1.default("Minimum amount must be zero or greater.", 400));
        return null;
    }
    if (maxAmount !== null && (!Number.isFinite(maxAmount) || maxAmount < 0)) {
        next(new ErrorHandler_1.default("Maximum amount must be zero or greater.", 400));
        return null;
    }
    if (minAmount !== null && maxAmount !== null && maxAmount < minAmount) {
        next(new ErrorHandler_1.default("Maximum amount cannot be less than minimum amount.", 400));
        return null;
    }
    return { name, value, minAmount, maxAmount, selectedProduct };
};
// create coupoun code
exports.createCouponCode = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const fields = validateCouponInput(req.body, next);
        if (!fields)
            return;
        const isCoupounCodeExists = await coupounCode_1.default.findOne({
            name: { $regex: `^${escapeRegex(fields.name)}$`, $options: "i" },
        });
        if (isCoupounCodeExists) {
            return next(new ErrorHandler_1.default("Coupon code already exists.", 400));
        }
        const coupounCode = await coupounCode_1.default.create({
            ...fields,
            shopId: String(req.seller._id),
        });
        res.status(201).json({ success: true, coupounCode });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// Update a coupon only when it belongs to the signed-in seller.
exports.updateCouponCode = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const fields = validateCouponInput(req.body, next);
        if (!fields)
            return;
        const coupon = await coupounCode_1.default.findOne({ _id: req.params.id, shopId: String(req.seller._id) });
        if (!coupon)
            return next(new ErrorHandler_1.default("Coupon code was not found in your shop.", 404));
        const duplicate = await coupounCode_1.default.findOne({
            name: { $regex: `^${escapeRegex(fields.name)}$`, $options: "i" },
            _id: { $ne: coupon._id },
        });
        if (duplicate)
            return next(new ErrorHandler_1.default("Coupon code already exists.", 400));
        coupon.name = fields.name;
        coupon.value = fields.value;
        coupon.minAmount = fields.minAmount;
        coupon.maxAmount = fields.maxAmount;
        coupon.selectedProduct = fields.selectedProduct;
        await coupon.save();
        res.status(200).json({ success: true, couponCode: coupon });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// get all coupons of a shop
exports.getCoupon = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const couponCodes = await coupounCode_1.default.find({ shopId: req.seller.id });
        res.status(201).json({
            success: true,
            couponCodes,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// delete coupoun code of a shop
exports.deleteCoupon = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const couponCode = await coupounCode_1.default.findOneAndDelete({
            _id: req.params.id,
            shopId: String(req.seller._id),
        });
        if (!couponCode) {
            return next(new ErrorHandler_1.default("Coupon code dosen't exists!", 400));
        }
        res.status(201).json({
            success: true,
            message: "Coupon code deleted successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// get coupon code value by its name
exports.getCouponValue = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const name = String(req.params.name || "").trim();
        const couponCode = await coupounCode_1.default.findOne({
            name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
        });
        res.status(200).json({
            success: true,
            couponCode,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
