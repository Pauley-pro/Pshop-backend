// Converted from Express JS — TypeScript (Mongoose).
import mongoose from "mongoose";

export interface OrderDocument extends mongoose.Document {
  [key: string]: any;

}


const orderSchema = new mongoose.Schema({
    cart:{
        type: Array,
        required: true,
    },
    shippingAddress:{
        type: Object,
        required: true,
    },
    user:{
        type: Object,
        required: true,
    },
    totalPrice:{
        type: Number,
        required: true,
    },
    status:{
        type: String,
        default: "Processing",
    },
    paymentInfo:{
        id:{
            type: String,
        },
        status: {
            type: String,
        },
        type:{
            type: String,
        },
    },
    paidAt:{
        type: Date,
        default: Date.now(),
    },
    deliveredAt: {
        type: Date,
    },
    statusHistory: [{
        status: {
            type: String,
            required: true,
        },
        updatedAt: {
            type: Date,
            required: true,
        },
    }],
    createdAt:{
        type: Date,
        default: Date.now(),
    },
});

const OrderModel = mongoose.model<OrderDocument>("Order", orderSchema);

export default OrderModel;
