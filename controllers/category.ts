// Category CRUD — read is public, writes require Admin. Mounted in src/app.ts.
import express, { Response, NextFunction } from "express";
import cloudinary from "cloudinary";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import ErrorHandler from "../utils/ErrorHandler";
import { isAuthenticated, isAdmin } from "../middleware/auth";
import Category from "../models/category";


// get all categories (public — shops + storefront)
export const getAllCategories = catchAsyncErrors(async (_req: any, res: Response, _next: NextFunction) => {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      categories,
    });
  });

// create category (admin)
export const createCategory = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { title, subTitle, image } = req.body;

      if (!title || !title.trim()) {
        return next(new ErrorHandler("Please enter a category title!", 400));
      }

      const exists = await Category.findOne({ title: title.trim() });
      if (exists) {
        return next(new ErrorHandler("Category already exists!", 400));
      }

      let imageData: { public_id: string; url: string } = {
        public_id: "",
        url: "",
      };
      if (image) {
        const myCloud = await cloudinary.v2.uploader.upload(image, {
          folder: "categories",
        });
        imageData = {
          public_id: myCloud.public_id,
          url: myCloud.secure_url,
        };
      }

      const category = await Category.create({
        title: title.trim(),
        subTitle: subTitle ?? "",
        image: imageData,
      });

      res.status(201).json({
        success: true,
        category,
      });
    } catch (error: any) {
      return next(new ErrorHandler((error as Error).message, 400));
    }
  });

// update category (admin)
export const updateCategory = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const category = await Category.findById(req.params.id);
      if (!category) {
        return next(new ErrorHandler("Category not found!", 404));
      }

      const { title, subTitle, image } = req.body;

      if (title && title.trim() && title.trim() !== category.title) {
        const exists = await Category.findOne({ title: title.trim() });
        if (exists) {
          return next(new ErrorHandler("Category already exists!", 400));
        }
        category.title = title.trim();
      }
      if (typeof subTitle === "string") {
        category.subTitle = subTitle;
      }

      if (image) {
        if (category.image?.public_id) {
          await cloudinary.v2.uploader.destroy(category.image.public_id);
        }
        const myCloud = await cloudinary.v2.uploader.upload(image, {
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
    } catch (error: any) {
      return next(new ErrorHandler((error as Error).message, 400));
    }
  });

// delete category (admin)
export const deleteCategory = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const category = await Category.findById(req.params.id);
      if (!category) {
        return next(new ErrorHandler("Category not found!", 404));
      }

      if (category.image?.public_id) {
        await cloudinary.v2.uploader.destroy(category.image.public_id);
      }

      await Category.findByIdAndDelete(req.params.id);

      res.status(200).json({
        success: true,
        message: "Category deleted successfully!",
      });
    } catch (error: any) {
      return next(new ErrorHandler((error as Error).message, 400));
    }
  });

