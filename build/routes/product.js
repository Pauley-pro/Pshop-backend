"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Endpoints for the product controller — wiring only, logic lives in ../controllers/product.
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const product_1 = require("../controllers/product");
const router = express_1.default.Router();
router.post("/create-product", auth_1.isSeller, product_1.createProduct);
router.get("/get-all-products-shop/:id", product_1.getAllProductsShop);
router.get("/get-shop-product/:id", auth_1.isSeller, product_1.getShopProduct);
router.put("/update-shop-product/:id", auth_1.isSeller, product_1.updateShopProduct);
router.delete("/delete-shop-product/:id", auth_1.isSeller, product_1.deleteShopProduct);
router.get("/get-all-products", product_1.getAllProducts);
router.get("/get-trending-products", product_1.getTrendingProducts);
router.put("/create-new-review", auth_1.isAuthenticated, product_1.createNewReview);
router.get("/admin-all-products", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), product_1.adminAllProducts);
exports.default = router;
