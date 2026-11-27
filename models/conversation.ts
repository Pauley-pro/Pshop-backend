// Converted from Express JS — TypeScript (Mongoose).
import mongoose from "mongoose";

export interface ConversationDocument extends mongoose.Document {
  [key: string]: any;

}


const conversationSchema = new mongoose.Schema(
  {
    groupTitle:{
        type: String,
    },
    members: {
      type: Array,
    },
    lastMessage: {
      type: String,
    },
    lastMessageId: {
      type: String,
    },
  },
  { timestamps: true }
);

const ConversationModel = mongoose.model<ConversationDocument>("Conversation", conversationSchema);

export default ConversationModel;
