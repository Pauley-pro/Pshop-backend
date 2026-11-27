// Endpoints for the coupounCode controller — wiring only, logic lives in ../controllers/coupounCode.
import express from "express";
import { isSeller } from "../middleware/auth";
import { createCouponCode, updateCouponCode, getCoupon, deleteCoupon, getCouponValue } from "../controllers/coupounCode";

const router = express.Router();

router.post("/create-coupon-code", isSeller, createCouponCode);

router.put("/update-coupon/:id", isSeller, updateCouponCode);

router.get("/get-coupon/:id", isSeller, getCoupon);

router.delete("/delete-coupon/:id", isSeller, deleteCoupon);

router.get("/get-coupon-value/:name", getCouponValue);

export default router;
