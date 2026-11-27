"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the coupounCode controller — wiring only, logic lives in ../controllers/coupounCode.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const coupounCode_1 = require("../controllers/coupounCode");
const router = express_1.default.Router();
router.post("/create-coupon-code", auth_1.isSeller, coupounCode_1.createCouponCode);
router.put("/update-coupon/:id", auth_1.isSeller, coupounCode_1.updateCouponCode);
router.get("/get-coupon/:id", auth_1.isSeller, coupounCode_1.getCoupon);
router.delete("/delete-coupon/:id", auth_1.isSeller, coupounCode_1.deleteCoupon);
router.get("/get-coupon-value/:name", coupounCode_1.getCouponValue);
exports.default = router;
