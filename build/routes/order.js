"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the order controller — wiring only, logic lives in ../controllers/order.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const order_1 = require("../controllers/order");
const router = express_1.default.Router();
router.post("/create-order", order_1.createOrder);
router.get("/get-all-orders/:userId", order_1.getAllOrders);
router.get("/get-seller-all-orders/:shopId", order_1.getSellerAllOrders);
router.put("/update-order-status/:id", auth_1.isSeller, order_1.updateOrderStatus);
router.put("/order-refund/:id", order_1.orderRefund);
router.put("/order-refund-success/:id", auth_1.isSeller, order_1.orderRefundSuccess);
router.get("/admin-all-orders", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), order_1.adminAllOrders);
exports.default = router;
