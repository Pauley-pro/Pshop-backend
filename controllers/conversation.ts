// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import Conversation from "../models/conversation";
import ErrorHandler from "../utils/ErrorHandler";
import catchAsyncErrors from "../middleware/catchAsyncErrors";
import express, { Request, Response, NextFunction } from "express";
import { isSeller, isAuthenticated } from "../middleware/auth";

// create a new conversation
export const createNewConversation = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { groupTitle, userId, sellerId } = req.body;

      const isConversationExist = await Conversation.findOne({ groupTitle });

      if (isConversationExist) {
        const conversation = isConversationExist;
        res.status(201).json({
          success: true,
          conversation,
        });
      } else {
        const conversation = await Conversation.create({
          members: [userId, sellerId],
          groupTitle: groupTitle,
        });

        res.status(201).json({
          success: true,
          conversation,
        });
      }
    } catch (error: any) {
      return next(new ErrorHandler(error.response.message, 500));
    }
  });

// get seller conversations
export const getAllConversationSeller = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const conversations = await Conversation.find({
        members: {
          $in: [req.params.id],
        },
      }).sort({ updatedAt: -1, createdAt: -1 });

      res.status(201).json({
        success: true,
        conversations,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 500));
    }
  });


// get user conversations
export const getAllConversationUser = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const conversations = await Conversation.find({
        members: {
          $in: [req.params.id],
        },
      }).sort({ updatedAt: -1, createdAt: -1 });

      res.status(201).json({
        success: true,
        conversations,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 500));
    }
  });

// update the last message
export const updateLastMessage = catchAsyncErrors(async (req: any, res: Response, next: NextFunction) => {
    try {
      const { lastMessage, lastMessageId } = req.body;

      const conversation = await Conversation.findByIdAndUpdate(req.params.id, {
        lastMessage,
        lastMessageId,
      });

      res.status(201).json({
        success: true,
        conversation,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error, 500));
    }
  });

