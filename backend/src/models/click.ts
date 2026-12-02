import { Schema, model, type InferSchemaType } from "mongoose";

const clickSchema = new Schema(
  {
    urlId: { type: Schema.Types.ObjectId, ref: "Url", required: true, index: true },
    shortCode: { type: String, required: true, index: true },
    clickedAt: { type: Date, default: Date.now, index: true },
    deviceType: { type: String, required: true },
    browser: { type: String, required: true },
    operatingSystem: { type: String, required: true },
    referrer: { type: String, default: "Direct" },
    country: { type: String },
  },
  { timestamps: false },
);

clickSchema.index({ urlId: 1, clickedAt: -1 });
clickSchema.index({ clickedAt: -1, urlId: 1 });

export type ClickDocument = InferSchemaType<typeof clickSchema>;
export const Click = model<ClickDocument>("Click", clickSchema);
