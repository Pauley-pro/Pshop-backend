"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAllOrders = exports.orderRefundSuccess = exports.orderRefund = exports.updateOrderStatus = exports.getSellerAllOrders = exports.getAllOrders = exports.createOrder = void 0;
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const order_1 = __importDefault(require("../models/order"));
const shop_1 = __importDefault(require("../models/shop"));
const product_1 = __importDefault(require("../models/product"));
// create new order
exports.createOrder = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const { cart, shippingAddress, user, paymentInfo } = req.body;
        //   group cart items by shopId
        const shopItemsMap = new Map();
        for (const item of cart) {
            const shopId = String(item.shopId || "");
            if (!shopId) {
                return next(new ErrorHandler_1.default("An item is missing its seller information.", 400));
            }
            if (!shopItemsMap.has(shopId)) {
                shopItemsMap.set(shopId, []);
            }
            shopItemsMap.get(shopId).push(item);
        }
        // create an order for each shop
        const orders = [];
        for (const items of shopItemsMap.values()) {
            const shopTotal = items.reduce((sum, item) => {
                const price = Number(item.discountPrice ?? item.price ?? 0);
                const quantity = Number(item.qty ?? 0);
                return sum + (Number.isFinite(price) && Number.isFinite(quantity) ? price * quantity : 0);
            }, 0);
            const order = await order_1.default.create({
                cart: items,
                shippingAddress,
                user,
                totalPrice: shopTotal,
                paymentInfo,
                statusHistory: [{ status: "Processing", updatedAt: new Date() }],
            });
            orders.push(order);
        }
        res.status(201).json({
            success: true,
            orders,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// get all orders of user
exports.getAllOrders = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const orders = await order_1.default.find({ "user._id": req.params.userId }).sort({
            createdAt: -1,
        });
        res.status(200).json({
            success: true,
            orders,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// get all orders of seller
exports.getSellerAllOrders = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const orders = await order_1.default.find({
            "cart.shopId": req.params.shopId,
        }).sort({
            createdAt: -1,
        });
        res.status(200).json({
            success: true,
            orders,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// update order status for seller
exports.updateOrderStatus = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const sellerId = String(req.seller._id || req.seller.id);
        const requestedStatus = String(req.body.status || "");
        const order = await order_1.default.findOne({ _id: req.params.id, "cart.shopId": sellerId });
        if (!order) {
            return next(new ErrorHandler_1.default("Order not found for this seller.", 404));
        }
        if (!["Transferred to delivery partner", "Delivered"].includes(requestedStatus)) {
            return next(new ErrorHandler_1.default("This order status is not supported.", 400));
        }
        if (order.status === requestedStatus) {
            return res.status(200).json({ success: true, order, message: "Order already has this status." });
        }
        const sellerItems = order.cart.filter((item) => String(item.shopId) === sellerId);
        if (sellerItems.length === 0) {
            return next(new ErrorHandler_1.default("This order has no items for your shop.", 403));
        }
        const inventory = [];
        if (requestedStatus === "Transferred to delivery partner" && order.status !== requestedStatus) {
            for (const item of sellerItems) {
                const quantity = Number(item.qty);
                const product = await product_1.default.findOne({ _id: item._id, shopId: sellerId });
                if (!Number.isFinite(quantity) || quantity <= 0 || !product || Number(product.stock) < quantity) {
                    return next(new ErrorHandler_1.default(`Unable to update stock for ${item.name || "an order item"}.`, 409));
                }
                inventory.push({ id: item._id, quantity });
            }
        }
        // Credit a seller only once per order. The order id is also recorded in
        // the seller ledger so retries after a partial failure cannot pay twice.
        if (requestedStatus === "Delivered") {
            const sellerGross = sellerItems.reduce((sum, item) => {
                const price = Number(item.discountPrice ?? item.price ?? 0);
                const quantity = Number(item.qty ?? 0);
                return sum + (Number.isFinite(price) && Number.isFinite(quantity) ? price * quantity : 0);
            }, 0);
            const sellerEarnings = Math.round(sellerGross * 0.9 * 100) / 100;
            await shop_1.default.updateOne({ _id: sellerId, "transections._id": { $ne: order._id } }, {
                $inc: { availableBalance: sellerEarnings },
                $push: {
                    transections: {
                        _id: order._id,
                        amount: sellerEarnings,
                        status: "Credited",
                        type: "order_earning",
                        currency: "usd",
                        createdAt: new Date(),
                    },
                },
            });
        }
        const statusUpdate = {
            status: requestedStatus,
        };
        if (requestedStatus === "Delivered") {
            statusUpdate.deliveredAt = new Date();
            statusUpdate["paymentInfo.status"] = "Succeeded";
        }
        const updatedOrder = await order_1.default.findOneAndUpdate({ _id: order._id, status: { $ne: requestedStatus } }, {
            $set: statusUpdate,
            $push: { statusHistory: { status: requestedStatus, updatedAt: new Date() } },
        }, { new: true });
        if (!updatedOrder) {
            return res.status(200).json({ success: true, order, message: "Order status was already updated." });
        }
        if (requestedStatus === "Transferred to delivery partner" && order.status !== "Transferred to delivery partner") {
            for (const item of inventory) {
                await product_1.default.updateOne({ _id: item.id, shopId: sellerId }, { $inc: { stock: -item.quantity, sold_out: item.quantity } });
            }
        }
        res.status(200).json({
            success: true,
            order: updatedOrder,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// give a refund ----- user
exports.orderRefund = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const order = await order_1.default.findById(req.params.id);
        if (!order) {
            return next(new ErrorHandler_1.default("Order not found with this id", 400));
        }
        order.status = req.body.status;
        order.statusHistory.push({ status: req.body.status, updatedAt: new Date() });
        await order.save({ validateBeforeSave: false });
        res.status(200).json({
            success: true,
            order,
            message: "Order Refund Request successfully!",
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// accept the refund ---- seller
exports.orderRefundSuccess = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const order = await order_1.default.findById(req.params.id);
        if (!order) {
            return next(new ErrorHandler_1.default("Order not found with this id", 400));
        }
        order.status = req.body.status;
        order.statusHistory.push({ status: req.body.status, updatedAt: new Date() });
        await order.save();
        res.status(200).json({
            success: true,
            message: "Order Refund successfull!",
        });
        if (req.body.status === "Refund Success") {
            order.cart.forEach(async (o) => {
                await updateOrder(o._id, o.qty);
            });
        }
        async function updateOrder(id, qty) {
            const product = await product_1.default.findById(id);
            if (!product)
                return;
            product.stock += qty;
            product.sold_out -= qty;
            await product.save({ validateBeforeSave: false });
        }
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// all orders --- for admin
exports.adminAllOrders = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    try {
        const orders = await order_1.default.find().sort({
            deliveredAt: -1,
            createdAt: -1,
        });
        res.status(201).json({
            success: true,
            orders,
        });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
