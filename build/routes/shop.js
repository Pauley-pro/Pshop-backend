"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the shop controller — wiring only, logic lives in ../controllers/shop.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const shop_1 = require("../controllers/shop");
const router = express_1.default.Router();
router.post("/create-shop", shop_1.createShop);
router.post("/activation", shop_1.activation);
router.post("/login-shop", shop_1.loginShop);
router.post("/forgot-password", shop_1.forgotSellerPassword);
router.post("/verify-reset-code", shop_1.verifySellerResetCode);
router.put("/reset-password", shop_1.resetSellerPasswordWithCode);
router.get("/getSeller", auth_1.isSeller, shop_1.getseller);
router.get("/logout", shop_1.logout);
router.get("/get-shop-info/:id", shop_1.getShopInfo);
router.put("/update-shop-avatar", auth_1.isSeller, shop_1.updateShopAvatar);
router.put("/update-seller-info", auth_1.isSeller, shop_1.updateSellerInfo);
router.get("/admin-all-sellers", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), shop_1.adminAllSellers);
router.delete("/delete-seller/:id", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), shop_1.deleteSeller);
router.put("/update-payment-methods", auth_1.isSeller, shop_1.updatePaymentMethods);
router.delete("/delete-withdraw-method/", auth_1.isSeller, shop_1.deleteWithdrawMethod);
exports.default = router;
