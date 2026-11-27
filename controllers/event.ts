// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import express, { Request, Response, NextFunction } from "express";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import Shop from "../models/shop";
import Event from "../models/event";
import { withCurrentShop } from "../utils/currentShop";
import ErrorHandler from "../utils/ErrorHandler";
import { isSeller, isAdmin, isAuthenticated } from "../middleware/auth";
import cloudinary from "cloudinary";

const MAX_EVENT_IMAGES = 5;
const MAX_EVENT_IMAGE_DATA_URL_LENGTH = 1_200_000;
const MAX_EVENT_IMAGES_DATA_URL_LENGTH = 6_000_000;

// create event
export const createEvent = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const shopId = req.body.shopId;
      const shop = await Shop.findById(shopId);
      if (!shop) {
        return next(new ErrorHandler("Shop Id is invalid!", 400));
      } else {
        let images = [];

        if (typeof req.body.images === "string") {
          images.push(req.body.images);
        } else {
          images = req.body.images;
        }

        const imagesLinks = [];

        for (let i = 0; i < images.length; i++) {
          const result = await cloudinary.v2.uploader.upload(images[i], {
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

        const event = await Event.create(productData);

        res.status(201).json({
          success: true,
          event,
        });
      }
    } catch (error: any) {
      return next(new ErrorHandler(error, 400));
    }
  });

// get all events
export const getAllEvents = async (req: any, res: Response, next: NextFunction) => {
  try {
    const events = await Event.find();
    res.status(201).json({
      success: true,
      events: await withCurrentShop(events),
    });
  } catch (error: any) {
    return next(new ErrorHandler(error, 400));
  }
};

// get all events of a shop
export const getAllEventsById = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const events = await Event.find({ shopId: req.params.id });

      res.status(201).json({
        success: true,
        events: await withCurrentShop(events),
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 400));
    }
  });

// delete event of a shop
export const deleteShopEvent = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const event = await Event.findById(req.params.id);

      if (!event) {
        return next(new ErrorHandler("Product is not found with this id", 404));
      }    

      for (let i = 0; i < event.images.length; i++) {
        const result = await cloudinary.v2.uploader.destroy(
          event.images[i].public_id
        );
      }
    
      await event.deleteOne();

      res.status(201).json({
        success: true,
        message: "Event Deleted successfully!",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 400));
    }
  });

// Update an event owned by the signed-in seller.
export const updateShopEvent = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
  const event = await Event.findOne({
    _id: req.params.id,
    shopId: String(req.seller._id),
  });

  if (!event) {
    return next(new ErrorHandler("Event is not found in your shop.", 404));
  }

  const {
    name,
    description,
    category,
    tags,
    originalPrice,
    discountPrice,
    stock,
    start_Date,
    Finish_Date,
  } = req.body;
  const parsedOriginalPrice = Number(originalPrice);
  const parsedDiscountPrice = Number(discountPrice);
  const parsedStock = Number(stock);
  const start = new Date(start_Date);
  const finish = new Date(Finish_Date);

  if (
    typeof name !== "string" || name.trim().length < 3 ||
    typeof description !== "string" || description.trim().length < 10 ||
    typeof category !== "string" || !category.trim() ||
    !Number.isFinite(parsedOriginalPrice) || parsedOriginalPrice <= 0 ||
    !Number.isFinite(parsedDiscountPrice) || parsedDiscountPrice <= 0 ||
    parsedDiscountPrice > parsedOriginalPrice ||
    !Number.isInteger(parsedStock) || parsedStock < 0 ||
    !Number.isFinite(start.getTime()) || !Number.isFinite(finish.getTime()) ||
    finish <= start
  ) {
    return next(new ErrorHandler("Please provide valid event details, pricing, stock, and dates.", 400));
  }

  const previousImages: any[] = event.images || [];
  const submittedImages = req.body.images;
  if (
    !Array.isArray(submittedImages) ||
    submittedImages.length === 0 ||
    submittedImages.length > MAX_EVENT_IMAGES
  ) {
    return next(new ErrorHandler(`Keep between 1 and ${MAX_EVENT_IMAGES} event images.`, 400));
  }

  const dataUrls = submittedImages.filter((image: any) => typeof image === "string");
  const invalidImage = submittedImages.some((image: any) => {
    if (typeof image === "string") {
      return !image.startsWith("data:image/") || image.length > MAX_EVENT_IMAGE_DATA_URL_LENGTH;
    }
    return !previousImages.some(
      (existing: any) => existing.public_id === image?.public_id && existing.url === image?.url
    );
  });

  if (
    invalidImage ||
    dataUrls.reduce((total: number, image: string) => total + image.length, 0) >
      MAX_EVENT_IMAGES_DATA_URL_LENGTH
  ) {
    return next(new ErrorHandler("Event images exceed the allowed upload size or are invalid.", 413));
  }

  const uploadedImages: Array<{ public_id: string; url: string }> = [];
  const updatedImages: Array<{ public_id: string; url: string }> = [];

  try {
    for (const image of submittedImages) {
      if (typeof image === "string") {
        const result = await cloudinary.v2.uploader.upload(image, { folder: "products" });
        const uploaded = { public_id: result.public_id, url: result.secure_url };
        uploadedImages.push(uploaded);
        updatedImages.push(uploaded);
      } else {
        const existing = previousImages.find((item: any) => item.public_id === image.public_id);
        if (existing) updatedImages.push(existing);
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
    event.images = updatedImages as any;
    await event.save();
  } catch (error: any) {
    await Promise.allSettled(
      uploadedImages.map((image) => cloudinary.v2.uploader.destroy(image.public_id))
    );
    return next(new ErrorHandler(error, 400));
  }

  const retainedIds = new Set(updatedImages.map((image) => image.public_id));
  await Promise.allSettled(
    previousImages
      .filter((image: any) => !retainedIds.has(image.public_id))
      .map((image: any) => cloudinary.v2.uploader.destroy(image.public_id))
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully.",
    event,
  });
});

// all events --- for admin
export const adminAllEvents = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const events = await Event.find().sort({
        createdAt: -1,
      });
      res.status(201).json({
        success: true,
        events,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

