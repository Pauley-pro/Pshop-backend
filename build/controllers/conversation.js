"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateLastMessage = exports.getAllConversationUser = exports.getAllConversationSeller = exports.createNewConversation = void 0;
// Converted from Express JS — TypeScript. Mounted in src/app.ts.
const conversation_1 = __importDefault(require("../models/conversation"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
// create a new conversation
exports.createNewConversation = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { groupTitle, userId, sellerId } = req.body;
        const isConversationExist = await conversation_1.default.findOne({ groupTitle });
        if (isConversationExist) {
            const conversation = isConversationExist;
            res.status(201).json({
                success: true,
                conversation,
            });
        }
        else {
            const conversation = await conversation_1.default.create({
                members: [userId, sellerId],
                groupTitle: groupTitle,
            });
            res.status(201).json({
                success: true,
                conversation,
            });
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.response.message, 500));
    }
});
// get seller conversations
exports.getAllConversationSeller = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const conversations = await conversation_1.default.find({
            members: {
                $in: [req.params.id],
            },
        }).sort({ updatedAt: -1, createdAt: -1 });
        res.status(201).json({
            success: true,
            conversations,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 500));
    }
});
// get user conversations
exports.getAllConversationUser = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const conversations = await conversation_1.default.find({
            members: {
                $in: [req.params.id],
            },
        }).sort({ updatedAt: -1, createdAt: -1 });
        res.status(201).json({
            success: true,
            conversations,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 500));
    }
});
// update the last message
exports.updateLastMessage = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { lastMessage, lastMessageId } = req.body;
        const conversation = await conversation_1.default.findByIdAndUpdate(req.params.id, {
            lastMessage,
            lastMessageId,
        });
        res.status(201).json({
            success: true,
            conversation,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error, 500));
    }
});
