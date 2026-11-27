// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import express, { Request, Response, NextFunction } from "express";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import Shop from "../models/shop";
import ErrorHandler from "../utils/ErrorHandler";
import { isSeller } from "../middleware/auth";
import CoupounCode from "../models/coupounCode";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateCouponInput = (body: any, next: NextFunction) => {
  const name = String(body.name || "").trim().toUpperCase();
  const value = Number(body.value);
  const minAmount = body.minAmount === "" || body.minAmount == null ? null : Number(body.minAmount);
  const maxAmount = body.maxAmount === "" || body.maxAmount == null ? null : Number(body.maxAmount);
  const selectedProduct = String(body.selectedProduct ?? body.selectedProducts ?? "").trim() || null;

  if (!name || name.length > 60) {
    next(new ErrorHandler("Coupon code must be between 1 and 60 characters.", 400));
    return null;
  }
  if (!Number.isFinite(value) || value <= 0 || value > 100) {
    next(new ErrorHandler("Discount must be greater than 0 and no more than 100%.", 400));
    return null;
  }
  if (minAmount !== null && (!Number.isFinite(minAmount) || minAmount < 0)) {
    next(new ErrorHandler("Minimum amount must be zero or greater.", 400));
    return null;
  }
  if (maxAmount !== null && (!Number.isFinite(maxAmount) || maxAmount < 0)) {
    next(new ErrorHandler("Maximum amount must be zero or greater.", 400));
    return null;
  }
  if (minAmount !== null && maxAmount !== null && maxAmount < minAmount) {
    next(new ErrorHandler("Maximum amount cannot be less than minimum amount.", 400));
    return null;
  }

  return { name, value, minAmount, maxAmount, selectedProduct };
};

// create coupoun code
export const createCouponCode = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const fields = validateCouponInput(req.body, next);
    if (!fields) return;

    const isCoupounCodeExists = await CoupounCode.findOne({
      name: { $regex: `^${escapeRegex(fields.name)}$`, $options: "i" },
    });
    if (isCoupounCodeExists) {
      return next(new ErrorHandler("Coupon code already exists.", 400));
    }

    const coupounCode = await CoupounCode.create({
      ...fields,
      shopId: String(req.seller._id),
    });

    res.status(201).json({ success: true, coupounCode });
  } catch (error: any) {
    return next(new ErrorHandler(error, 400));
  }
});

// Update a coupon only when it belongs to the signed-in seller.
export const updateCouponCode = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  try {
    const fields = validateCouponInput(req.body, next);
    if (!fields) return;

    const coupon = await CoupounCode.findOne({ _id: req.params.id, shopId: String(req.seller._id) });
    if (!coupon) return next(new ErrorHandler("Coupon code was not found in your shop.", 404));

    const duplicate = await CoupounCode.findOne({
      name: { $regex: `^${escapeRegex(fields.name)}$`, $options: "i" },
      _id: { $ne: coupon._id },
    });
    if (duplicate) return next(new ErrorHandler("Coupon code already exists.", 400));

    coupon.name = fields.name;
    coupon.value = fields.value;
    coupon.minAmount = fields.minAmount;
    coupon.maxAmount = fields.maxAmount;
    coupon.selectedProduct = fields.selectedProduct;
    await coupon.save();

    res.status(200).json({ success: true, couponCode: coupon });
  } catch (error: any) {
    return next(new ErrorHandler(error, 400));
  }
});

// get all coupons of a shop
export const getCoupon = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const couponCodes = await CoupounCode.find({ shopId: req.seller.id });
      res.status(201).json({
        success: true,
        couponCodes,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 400));
    }
  });

// delete coupoun code of a shop
export const deleteCoupon = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const couponCode = await CoupounCode.findOneAndDelete({
        _id: req.params.id,
        shopId: String(req.seller._id),
      });

      if (!couponCode) {
        return next(new ErrorHandler("Coupon code dosen't exists!", 400));
      }
      res.status(201).json({
        success: true,
        message: "Coupon code deleted successfully!",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 400));
    }
  });

// get coupon code value by its name
export const getCouponValue = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const name = String(req.params.name || "").trim();
      const couponCode = await CoupounCode.findOne({
        name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
      });

      res.status(200).json({
        success: true,
        couponCode,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 400));
    }
  });

