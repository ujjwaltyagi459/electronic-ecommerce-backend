import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    image: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

bannerSchema.index({ isActive: 1, displayOrder: 1 });

const Banner = mongoose.model("Banner", bannerSchema);

export default Banner;
