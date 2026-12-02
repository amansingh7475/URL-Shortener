import { Schema, model, type InferSchemaType } from "mongoose";

const urlSchema = new Schema(
  {
    originalUrl: { type: String, required: true, trim: true },
    shortCode: { type: String, required: true, unique: true, index: true },
    shortUrl: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    expiresAt: { type: Date, default: null, index: true },
    passwordHash: { type: String, select: false },
    isPasswordProtected: { type: Boolean, default: false },
  },
  { timestamps: true },
);

urlSchema.index({ userId: 1, createdAt: -1 });
urlSchema.index({ userId: 1, shortCode: 1 });

export type UrlDocument = InferSchemaType<typeof urlSchema>;
export const Url = model<UrlDocument>("Url", urlSchema);
