// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import Messages from "../models/messages";
import ErrorHandler from "../utils/ErrorHandler";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import express, { Request, Response, NextFunction } from "express";
import cloudinary from "cloudinary";

// create new message
export const createNewMessage = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const messageData = req.body;

      if (req.body.images) {
        const myCloud = await cloudinary.v2.uploader.upload(req.body.images, {
          folder: "messages",
        });
        messageData.images = {
          public_id: myCloud.public_id,
          url: myCloud.url,
        };
      }

      messageData.conversationId = req.body.conversationId;
      messageData.sender = req.body.sender;
      messageData.text = req.body.text;

      const message = new Messages({
        conversationId: messageData.conversationId,
        text: messageData.text,
        sender: messageData.sender,
        images: messageData.images ? messageData.images : undefined,
      });

      await message.save();

      res.status(201).json({
        success: true,
        message,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

// get all messages with conversation id
export const getAllMessages = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const messages = await Messages.find({
        conversationId: req.params.id,
      });

      res.status(201).json({
        success: true,
        messages,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  });

