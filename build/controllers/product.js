"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAllProducts = exports.createNewReview = exports.getTrendingProducts = exports.getAllProducts = exports.deleteShopProduct = exports.updateShopProduct = exports.getShopProduct = exports.getAllProductsShop = exports.createProduct = void 0;
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const product_1 = __importDefault(require("../models/product"));
const order_1 = __importDefault(require("../models/order"));
const shop_1 = __importDefault(require("../models/shop"));
const currentShop_1 = require("../utils/currentShop");
const cloudinary_1 = __importDefault(require("cloudinary"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const MAX_PRODUCT_IMAGES = 5;
const MAX_IMAGE_DATA_URL_LENGTH = 1200000;
const MAX_IMAGES_DATA_URL_LENGTH = 6000000;
// create product
exports.createProduct = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const shopId = req.body.shopId;
        if (!req.seller || String(req.seller._id) !== String(shopId)) {
            return next(new ErrorHandler_1.default("You can only publish products to your own shop.", 403));
        }
        const submittedImages = req.body.images;
        const images = typeof submittedImages === "string"
            ? [submittedImages]
            : submittedImages;
        if (!Array.isArray(images) ||
            images.length === 0 ||
            images.length > MAX_PRODUCT_IMAGES) {
            return next(new ErrorHandler_1.default(`Upload between 1 and ${MAX_PRODUCT_IMAGES} product images.`, 400));
        }
        if (images.some((image) => typeof image !== "string" ||
            !image.startsWith("data:image/") ||
            image.length > MAX_IMAGE_DATA_URL_LENGTH) ||
            images.reduce((total, image) => total + image.length, 0) >
                MAX_IMAGES_DATA_URL_LENGTH) {
            return next(new ErrorHandler_1.default("Product images exceed the allowed upload size. Please use smaller images.", 413));
        }
        const shop = await shop_1.default.findById(shopId);
        if (!shop) {
            return next(new ErrorHandler_1.default("Shop Id is invalid!", 400));
        }
        else {
            const imagesLinks = [];
            for (let i = 0; i < images.length; i++) {
                const result = await cloudinary_1.default.v2.uploader.upload(images[i], {
                    folder: "products",
                });
                imagesLinks.push({
                    public_id: result.public_id,
                    url: result.secure_url,
                });
            }
            const productData = req.body;
            productData.images = imagesLinks;
            productData.shop = shop;
            const product = await product_1.default.create(productData);
            res.status(201).json({
                success: true,
                product,
            });
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// get all products of a shop
exports.getAllProductsShop = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const products = await product_1.default.find({ shopId: req.params.id });
        res.status(201).json({
            success: true,
            products: await (0, currentShop_1.withCurrentShop)(products),
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// Get one product belonging to the authenticated seller for editing.
exports.getShopProduct = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const product = await product_1.default.findOne({
        _id: req.params.id,
        shopId: String(req.seller._id),
    });
    if (!product) {
        return next(new ErrorHandler_1.default("Product is not found in your shop.", 404));
    }
    res.status(200).json({ success: true, product });
});
// Update a seller's product details without replacing its existing images.
exports.updateShopProduct = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const product = await product_1.default.findOne({
        _id: req.params.id,
        shopId: String(req.seller._id),
    });
    if (!product) {
        return next(new ErrorHandler_1.default("Product is not found in your shop.", 404));
    }
    const { name, description, category, tags, originalPrice, discountPrice, stock } = req.body;
    const parsedOriginalPrice = Number(originalPrice);
    const parsedDiscountPrice = Number(discountPrice);
    const parsedStock = Number(stock);
    if (typeof name !== "string" ||
        name.trim().length < 3 ||
        typeof description !== "string" ||
        description.trim().length < 10 ||
        typeof category !== "string" ||
        !category.trim() ||
        !Number.isFinite(parsedOriginalPrice) ||
        parsedOriginalPrice <= 0 ||
        !Number.isFinite(parsedDiscountPrice) ||
        parsedDiscountPrice < 0 ||
        parsedDiscountPrice > parsedOriginalPrice ||
        !Number.isInteger(parsedStock) ||
        parsedStock < 0) {
        return next(new ErrorHandler_1.default("Please provide valid product details and pricing.", 400));
    }
    const previousImages = product.images || [];
    const uploadedImages = [];
    let updatedImages = previousImages;
    try {
        if (req.body.images !== undefined) {
            const submittedImages = req.body.images;
            if (!Array.isArray(submittedImages) ||
                submittedImages.length === 0 ||
                submittedImages.length > MAX_PRODUCT_IMAGES) {
                return next(new ErrorHandler_1.default(`Keep between 1 and ${MAX_PRODUCT_IMAGES} product images.`, 400));
            }
            const dataUrls = submittedImages.filter((image) => typeof image === "string");
            const invalidImage = submittedImages.some((image) => {
                if (typeof image === "string") {
                    return (!image.startsWith("data:image/") ||
                        image.length > MAX_IMAGE_DATA_URL_LENGTH);
                }
                return !previousImages.some((existing) => existing.public_id === image?.public_id &&
                    existing.url === image?.url);
            });
            if (invalidImage ||
                dataUrls.reduce((total, image) => total + image.length, 0) >
                    MAX_IMAGES_DATA_URL_LENGTH) {
                return next(new ErrorHandler_1.default("Product images exceed the allowed upload size or contain an invalid image.", 413));
            }
            updatedImages = [];
            for (const image of submittedImages) {
                if (typeof image === "string") {
                    const result = await cloudinary_1.default.v2.uploader.upload(image, {
                        folder: "products",
                    });
                    const uploaded = { public_id: result.public_id, url: result.secure_url };
                    uploadedImages.push(uploaded);
                    updatedImages.push(uploaded);
                }
                else {
                    const existing = previousImages.find((item) => item.public_id === image.public_id);
                    updatedImages.push(existing);
                }
            }
        }
        product.name = name.trim();
        product.description = description.trim();
        product.category = category.trim();
        product.tags = typeof tags === "string" ? tags.trim() : "";
        product.originalPrice = parsedOriginalPrice;
        product.discountPrice = parsedDiscountPrice;
        product.stock = parsedStock;
        if (req.body.images !== undefined)
            product.images = updatedImages;
        await product.save();
    }
    catch (error) {
        await Promise.allSettled(uploadedImages.map((image) => cloudinary_1.default.v2.uploader.destroy(image.public_id)));
        return next(new ErrorHandler_1.default(error, 400));
    }
    if (req.body.images !== undefined) {
        const retainedIds = new Set(updatedImages.map((image) => image.public_id));
        await Promise.allSettled(previousImages
            .filter((image) => !retainedIds.has(image.public_id))
            .map((image) => cloudinary_1.default.v2.uploader.destroy(image.public_id)));
    }
    res.status(200).json({
        success: true,
        message: "Product updated successfully.",
        product,
    });
});
// delete product of a shop
exports.deleteShopProduct = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const product = await product_1.default.findOneAndDelete({
            _id: req.params.id,
            shopId: String(req.seller._id),
        });
        if (!product) {
            return next(new ErrorHandler_1.default("Product is not found in your shop.", 404));
        }
        // Remove the database record first. Cloudinary cleanup should not make a
        // successfully deleted product appear to remain in the seller catalog.
        await Promise.allSettled((product.images || []).map((image) => cloudinary_1.default.v2.uploader.destroy(image.public_id)));
        res.status(200).json({
            success: true,
            message: "Product Deleted successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// get all products
exports.getAllProducts = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const products = await product_1.default.find().sort({ createdAt: -1 });
        res.status(201).json({
            success: true,
            products: await (0, currentShop_1.withCurrentShop)(products),
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// Public trending products ranked by sales, rating, and recency.
exports.getTrendingProducts = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const requestedLimit = Number.parseInt(req.query.limit, 10);
        const limit = Number.isFinite(requestedLimit)
            ? Math.min(Math.max(requestedLimit, 1), 24)
            : 8;
        const products = await product_1.default.find()
            .sort({ sold_out: -1, ratings: -1, createdAt: -1 })
            .limit(limit);
        res.status(200).json({ success: true, products: await (0, currentShop_1.withCurrentShop)(products) });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 500));
    }
});
// review for a product
exports.createNewReview = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { user, rating, comment, productId, orderId } = req.body;
        const product = await product_1.default.findById(productId);
        if (!product) {
            return next(new ErrorHandler_1.default("Product not found", 404));
        }
        const review = {
            user,
            rating,
            comment,
            productId,
        };
        const isReviewed = product.reviews.find((rev) => rev.user._id === req.user._id);
        if (isReviewed) {
            product.reviews.forEach((rev) => {
                if (rev.user._id === req.user._id) {
                    (rev.rating = rating), (rev.comment = comment), (rev.user = user);
                }
            });
        }
        else {
            product.reviews.push(review);
        }
        let avg = 0;
        product.reviews.forEach((rev) => {
            avg += rev.rating;
        });
        product.ratings = avg / product.reviews.length;
        await product.save({ validateBeforeSave: false });
        await order_1.default.findByIdAndUpdate(orderId, { $set: { "cart.$[elem].isReviewed": true } }, { arrayFilters: [{ "elem._id": productId }], new: true });
        res.status(200).json({
            success: true,
            message: "Reviwed succesfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// all products --- for admin
exports.adminAllProducts = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const products = await product_1.default.find().sort({
            createdAt: -1,
        });
        res.status(201).json({
            success: true,
            products,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
