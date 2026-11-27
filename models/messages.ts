// Converted from Express JS — TypeScript (Mongoose).
import mongoose from "mongoose";

export interface MessagesDocument extends mongoose.Document {
  [key: string]: any;

}


const messagesSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
    },
    text: {
      type: String,
    },
    sender: {
      type: String,
    },
    images: {
      public_id: {
        type: String,
      },
      url: {
        type: String,
      },
    },
  },
  { timestamps: true }
);

const MessagesModel = mongoose.model<MessagesDocument>("Messages", messagesSchema);

export default MessagesModel;
