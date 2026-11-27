// Converted from Express JS — TypeScript (Mongoose).
import mongoose from "mongoose";

export interface WithdrawDocument extends mongoose.Document {
  [key: string]: any;

}


const withdrawSchema = new mongoose.Schema({
  seller: {
    type: Object,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: "usd",
  },
  method: {
    type: String,
    enum: ["bank", "stripe"],
    default: "bank",
  },
  destination: {
    type: Object,
    required: true,
  },
  status: {
    type: String,
    default: "Processing",
    enum: ["Processing", "Paying", "Refunding", "Failed", "succeed"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt:{
    type: Date,
  },
  stripeTransferId: String,
});

const WithdrawModel = mongoose.model<WithdrawDocument>("Withdraw", withdrawSchema);

export default WithdrawModel;
