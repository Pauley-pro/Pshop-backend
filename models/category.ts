// Category model — managed dynamically from the admin dashboard.
import mongoose from "mongoose";

export interface CategoryDocument extends mongoose.Document {
  [key: string]: any;
}

const categorySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Please enter a category title!"],
    unique: true,
    trim: true,
  },
  subTitle: {
    type: String,
    default: "",
  },
  image: {
    public_id: {
      type: String,
      default: "",
    },
    url: {
      type: String,
      default: "",
    },
  },
  createdAt: {
    type: Date,
    default: Date.now(),
  },
});

const CategoryModel = mongoose.model<CategoryDocument>(
  "Category",
  categorySchema
);

export default CategoryModel;
