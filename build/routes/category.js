"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const category_1 = require("../controllers/category");
const router = express_1.default.Router();
router.get("/get-all-categories", category_1.getAllCategories);
router.post("/create-category", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), category_1.createCategory);
router.put("/update-category/:id", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), category_1.updateCategory);
router.delete("/delete-category/:id", auth_1.isAuthenticated, (0, auth_1.isAdmin)("Admin"), category_1.deleteCategory);
exports.default = router;
