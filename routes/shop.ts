// Endpoints for the shop controller — wiring only, logic lives in ../controllers/shop.
import express from "express";
import { isAuthenticated, isSeller, isAdmin } from "../middleware/auth";
import { createShop, activation, loginShop, getseller, logout, getShopInfo, updateShopAvatar, updateSellerInfo, adminAllSellers, deleteSeller, updatePaymentMethods, deleteWithdrawMethod, forgotSellerPassword, verifySellerResetCode, resetSellerPasswordWithCode } from "../controllers/shop";

const router = express.Router();

router.post("/create-shop", createShop);

router.post("/activation", activation);

router.post("/login-shop", loginShop);

router.post("/forgot-password", forgotSellerPassword);

router.post("/verify-reset-code", verifySellerResetCode);

router.put("/reset-password", resetSellerPasswordWithCode);

router.get("/getSeller", isSeller, getseller);

router.get("/logout", logout);

router.get("/get-shop-info/:id", getShopInfo);

router.put("/update-shop-avatar", isSeller, updateShopAvatar);

router.put("/update-seller-info", isSeller, updateSellerInfo);

router.get("/admin-all-sellers", isAuthenticated, isAdmin("Admin"), adminAllSellers);

router.delete("/delete-seller/:id", isAuthenticated, isAdmin("Admin"), deleteSeller);

router.put("/update-payment-methods", isSeller, updatePaymentMethods);

router.delete("/delete-withdraw-method/", isSeller, deleteWithdrawMethod);

export default router;
