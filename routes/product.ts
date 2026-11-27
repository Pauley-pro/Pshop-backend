// Endpoints for the product controller — wiring only, logic lives in ../controllers/product.
import express from "express";
import { isAuthenticated, isSeller, isAdmin } from "../middleware/auth";
import { createProduct, getAllProductsShop, getShopProduct, updateShopProduct, deleteShopProduct, getAllProducts, getTrendingProducts, createNewReview, adminAllProducts } from "../controllers/product";

const router = express.Router();

router.post("/create-product", isSeller, createProduct);

router.get("/get-all-products-shop/:id", getAllProductsShop);

router.get("/get-shop-product/:id", isSeller, getShopProduct);

router.put("/update-shop-product/:id", isSeller, updateShopProduct);

router.delete("/delete-shop-product/:id", isSeller, deleteShopProduct);

router.get("/get-all-products", getAllProducts);

router.get("/get-trending-products", getTrendingProducts);

router.put("/create-new-review", isAuthenticated, createNewReview);

router.get("/admin-all-products", isAuthenticated, isAdmin("Admin"), adminAllProducts);

export default router;
