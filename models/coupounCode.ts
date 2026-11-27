// Converted from Express JS — TypeScript (Mongoose).
import mongoose from "mongoose";

export interface CoupouncodeDocument extends mongoose.Document {
  [key: string]: any;

}


const coupounCodeSchema = new mongoose.Schema({
    name:{
        type: String,
        required:[true,"Please enter your coupoun code name!"],
        unique: true,
    },
    value:{
        type: Number,
        required: true,
    },
    minAmount:{
        type: Number,
    },
    maxAmount:{
        type: Number,
    },
    shopId:{
     type: String,
     required: true,
    },
    selectedProduct:{
     type: String,
    },
    createdAt:{
        type: Date,
        default: Date.now(),
    }
});

const CoupounCodeModel = mongoose.model<CoupouncodeDocument>("CoupounCode", coupounCodeSchema);

export default CoupounCodeModel;
