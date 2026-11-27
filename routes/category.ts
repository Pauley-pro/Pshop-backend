import express from "express";
import { isAuthenticated, isAdmin } from "../middleware/auth";
import { getAllCategories, createCategory, updateCategory, deleteCategory } from "../controllers/category";

const router = express.Router();

router.get("/get-all-categories", getAllCategories);

router.post("/create-category", isAuthenticated, isAdmin("Admin"), createCategory);

router.put("/update-category/:id", isAuthenticated, isAdmin("Admin"), updateCategory);

router.delete("/delete-category/:id", isAuthenticated, isAdmin("Admin"), deleteCategory);

export default router;
