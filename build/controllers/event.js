"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAllEvents = exports.updateShopEvent = exports.deleteShopEvent = exports.getAllEventsById = exports.getAllEvents = exports.createEvent = void 0;
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const shop_1 = __importDefault(require("../models/shop"));
const event_1 = __importDefault(require("../models/event"));
const currentShop_1 = require("../utils/currentShop");
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const cloudinary_1 = __importDefault(require("cloudinary"));
const MAX_EVENT_IMAGES = 5;
const MAX_EVENT_IMAGE_DATA_URL_LENGTH = 1200000;
const MAX_EVENT_IMAGES_DATA_URL_LENGTH = 6000000;
// create event
exports.createEvent = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const shopId = req.body.shopId;
        const shop = await shop_1.default.findById(shopId);
        if (!shop) {
            return next(new ErrorHandler_1.default("Shop Id is invalid!", 400));
        }
        else {
            let images = [];
            if (typeof req.body.images === "string") {
                images.push(req.body.images);
            }
            else {
                images = req.body.images;
            }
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
            const event = await event_1.default.create(productData);
            res.status(201).json({
                success: true,
                event,
            });
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// get all events
const getAllEvents = async (req, res, next) => {
    try {
        const events = await event_1.default.find();
        res.status(201).json({
            success: true,
            events: await (0, currentShop_1.withCurrentShop)(events),
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
};
exports.getAllEvents = getAllEvents;
// get all events of a shop
exports.getAllEventsById = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const events = await event_1.default.find({ shopId: req.params.id });
        res.status(201).json({
            success: true,
            events: await (0, currentShop_1.withCurrentShop)(events),
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// delete event of a shop
exports.deleteShopEvent = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const event = await event_1.default.findById(req.params.id);
        if (!event) {
            return next(new ErrorHandler_1.default("Product is not found with this id", 404));
        }
        for (let i = 0; i < event.images.length; i++) {
            const result = await cloudinary_1.default.v2.uploader.destroy(event.images[i].public_id);
        }
        await event.deleteOne();
        res.status(201).json({
            success: true,
            message: "Event Deleted successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 400));
    }
});
// Update an event owned by the signed-in seller.
exports.updateShopEvent = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const event = await event_1.default.findOne({
        _id: req.params.id,
        shopId: String(req.seller._id),
    });
    if (!event) {
        return next(new ErrorHandler_1.default("Event is not found in your shop.", 404));
    }
    const { name, description, category, tags, originalPrice, discountPrice, stock, start_Date, Finish_Date, } = req.body;
    const parsedOriginalPrice = Number(originalPrice);
    const parsedDiscountPrice = Number(discountPrice);
    const parsedStock = Number(stock);
    const start = new Date(start_Date);
    const finish = new Date(Finish_Date);
    if (typeof name !== "string" || name.trim().length < 3 ||
        typeof description !== "string" || description.trim().length < 10 ||
        typeof category !== "string" || !category.trim() ||
        !Number.isFinite(parsedOriginalPrice) || parsedOriginalPrice <= 0 ||
        !Number.isFinite(parsedDiscountPrice) || parsedDiscountPrice <= 0 ||
        parsedDiscountPrice > parsedOriginalPrice ||
        !Number.isInteger(parsedStock) || parsedStock < 0 ||
        !Number.isFinite(start.getTime()) || !Number.isFinite(finish.getTime()) ||
        finish <= start) {
        return next(new ErrorHandler_1.default("Please provide valid event details, pricing, stock, and dates.", 400));
    }
    const previousImages = event.images || [];
    const submittedImages = req.body.images;
    if (!Array.isArray(submittedImages) ||
        submittedImages.length === 0 ||
        submittedImages.length > MAX_EVENT_IMAGES) {
        return next(new ErrorHandler_1.default(`Keep between 1 and ${MAX_EVENT_IMAGES} event images.`, 400));
    }
    const dataUrls = submittedImages.filter((image) => typeof image === "string");
    const invalidImage = submittedImages.some((image) => {
        if (typeof image === "string") {
            return !image.startsWith("data:image/") || image.length > MAX_EVENT_IMAGE_DATA_URL_LENGTH;
        }
        return !previousImages.some((existing) => existing.public_id === image?.public_id && existing.url === image?.url);
    });
    if (invalidImage ||
        dataUrls.reduce((total, image) => total + image.length, 0) >
            MAX_EVENT_IMAGES_DATA_URL_LENGTH) {
        return next(new ErrorHandler_1.default("Event images exceed the allowed upload size or are invalid.", 413));
    }
    const uploadedImages = [];
    const updatedImages = [];
    try {
        for (const image of submittedImages) {
            if (typeof image === "string") {
                const result = await cloudinary_1.default.v2.uploader.upload(image, { folder: "products" });
                const uploaded = { public_id: result.public_id, url: result.secure_url };
                uploadedImages.push(uploaded);
                updatedImages.push(uploaded);
            }
            else {
                const existing = previousImages.find((item) => item.public_id === image.public_id);
                if (existing)
                    updatedImages.push(existing);
            }
        }
        event.name = name.trim();
        event.description = description.trim();
        event.category = category.trim();
        event.tags = typeof tags === "string" ? tags.trim() : "";
        event.originalPrice = parsedOriginalPrice;
        event.discountPrice = parsedDiscountPrice;
        event.stock = parsedStock;
        event.start_Date = start;
        event.Finish_Date = finish;
        event.images = updatedImages;
        await event.save();
    }
    catch (error) {
        await Promise.allSettled(uploadedImages.map((image) => cloudinary_1.default.v2.uploader.destroy(image.public_id)));
        return next(new ErrorHandler_1.default(error, 400));
    }
    const retainedIds = new Set(updatedImages.map((image) => image.public_id));
    await Promise.allSettled(previousImages
        .filter((image) => !retainedIds.has(image.public_id))
        .map((image) => cloudinary_1.default.v2.uploader.destroy(image.public_id)));
    res.status(200).json({
        success: true,
        message: "Event updated successfully.",
        event,
    });
});
// all events --- for admin
exports.adminAllEvents = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const events = await event_1.default.find().sort({
            createdAt: -1,
        });
        res.status(201).json({
            success: true,
            events,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
