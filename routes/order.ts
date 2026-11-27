// Endpoints for the order controller — wiring only, logic lives in ../controllers/order.
import express from "express";
import { isAuthenticated, isSeller, isAdmin } from "../middleware/auth";
import { createOrder, getAllOrders, getSellerAllOrders, updateOrderStatus, orderRefund, orderRefundSuccess, adminAllOrders } from "../controllers/order";

const router = express.Router();

router.post("/create-order", createOrder);

router.get("/get-all-orders/:userId", getAllOrders);

router.get("/get-seller-all-orders/:shopId", getSellerAllOrders);

router.put("/update-order-status/:id", isSeller, updateOrderStatus);

router.put("/order-refund/:id", orderRefund);

router.put("/order-refund-success/:id", isSeller, orderRefundSuccess);

router.get("/admin-all-orders", isAuthenticated, isAdmin("Admin"), adminAllOrders);

export default router;
