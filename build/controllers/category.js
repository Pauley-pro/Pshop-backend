"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCategory = exports.updateCategory = exports.createCategory = exports.getAllCategories = void 0;
const cloudinary_1 = __importDefault(require("cloudinary"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const category_1 = __importDefault(require("../models/category"));
// get all categories (public — shops + storefront)
exports.getAllCategories = (0, catchAsyncErrors_1.default)(async (_req, res, _next) => {
    const categories = await category_1.default.find().sort({ createdAt: -1 });
    res.status(200).json({
        success: true,
        categories,
    });
});
// create category (admin)
exports.createCategory = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { title, subTitle, image } = req.body;
        if (!title || !title.trim()) {
            return next(new ErrorHandler_1.default("Please enter a category title!", 400));
        }
        const exists = await category_1.default.findOne({ title: title.trim() });
        if (exists) {
            return next(new ErrorHandler_1.default("Category already exists!", 400));
        }
        let imageData = {
            public_id: "",
            url: "",
        };
        if (image) {
            const myCloud = await cloudinary_1.default.v2.uploader.upload(image, {
                folder: "categories",
            });
            imageData = {
                public_id: myCloud.public_id,
                url: myCloud.secure_url,
            };
        }
        const category = await category_1.default.create({
            title: title.trim(),
            subTitle: subTitle ?? "",
            image: imageData,
        });
        res.status(201).json({
            success: true,
            category,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 400));
    }
});
// update category (admin)
exports.updateCategory = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const category = await category_1.default.findById(req.params.id);
        if (!category) {
            return next(new ErrorHandler_1.default("Category not found!", 404));
        }
        const { title, subTitle, image } = req.body;
        if (title && title.trim() && title.trim() !== category.title) {
            const exists = await category_1.default.findOne({ title: title.trim() });
            if (exists) {
                return next(new ErrorHandler_1.default("Category already exists!", 400));
            }
            category.title = title.trim();
        }
        if (typeof subTitle === "string") {
            category.subTitle = subTitle;
        }
        if (image) {
            if (category.image?.public_id) {
                await cloudinary_1.default.v2.uploader.destroy(category.image.public_id);
            }
            const myCloud = await cloudinary_1.default.v2.uploader.upload(image, {
                folder: "categories",
            });
            category.image = {
                public_id: myCloud.public_id,
                url: myCloud.secure_url,
            };
        }
        await category.save();
        res.status(200).json({
            success: true,
            category,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 400));
    }
});
// delete category (admin)
exports.deleteCategory = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const category = await category_1.default.findById(req.params.id);
        if (!category) {
            return next(new ErrorHandler_1.default("Category not found!", 404));
        }
        if (category.image?.public_id) {
            await cloudinary_1.default.v2.uploader.destroy(category.image.public_id);
        }
        await category_1.default.findByIdAndDelete(req.params.id);
        res.status(200).json({
            success: true,
            message: "Category deleted successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 400));
    }
});
