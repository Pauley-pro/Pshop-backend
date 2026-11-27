"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllMessages = exports.createNewMessage = void 0;
// Converted from Express JS — TypeScript. Mounted in src/app.ts.
const messages_1 = __importDefault(require("../models/messages"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const cloudinary_1 = __importDefault(require("cloudinary"));
// create new message
exports.createNewMessage = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const messageData = req.body;
        if (req.body.images) {
            const myCloud = await cloudinary_1.default.v2.uploader.upload(req.body.images, {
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
        const message = new messages_1.default({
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
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// get all messages with conversation id
exports.getAllMessages = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const messages = await messages_1.default.find({
            conversationId: req.params.id,
        });
        res.status(201).json({
            success: true,
            messages,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
