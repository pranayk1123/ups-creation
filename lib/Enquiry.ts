import mongoose, { Schema, models } from "mongoose";

const EnquirySchema = new Schema(
  {
    type: {
      type: String,
      enum: ["product", "wishlist", "custom"],
      default: "product",
    },
    customerName: { type: String, required: true },
    customerContact: { type: String, required: true },
    message: { type: String, default: "" },
    items: [
      {
        productId: String,
        name: String,
        price: String,
        image: String,
      },
    ],
    status: {
      type: String,
      enum: ["new", "done"],
      default: "new",
    },
  },
  { timestamps: true }
);

const Enquiry = models.Enquiry || mongoose.model("Enquiry", EnquirySchema);

export default Enquiry;
