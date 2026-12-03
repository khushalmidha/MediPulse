import mongoose from "mongoose";
import { chatAttachmentFields } from "../services/chatAttachment.js";

const messageSchema = new mongoose.Schema(
	{
		...chatAttachmentFields,
		author: {
			type: mongoose.Schema.Types.ObjectId,
			required: true,
		},
    author_name: {
      type:String,
      required:true,
    },
		content: {
			type: String,
			required: true,
		},
    community: {
      type: mongoose.Schema.Types.ObjectId
    },
    isAnnouncement: {
      type: Boolean,
      default: false,
    },
    isRemoved: {
      type: Boolean,
      default: false,
    },
    reports: [
      {
        reportedBy: { type: mongoose.Schema.Types.ObjectId },
        reason: { type: String, required: true },
        reportedAt: { type: Date, default: Date.now },
      },
    ],
    reportsDismissed: {
      type: Boolean,
      default: false,
    },
    dismissedBy: {
      type: mongoose.Schema.Types.ObjectId,
    },
    dismissedAt: {
      type: Date,
    },
    originalContent: {
      type: String,
    },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
    },
    moderatedAt: {
      type: Date,
    },
	},
	{
		timestamps: true,
	},
);

messageSchema.index({ community: 1, createdAt: 1 });
messageSchema.index({ community: 1, "reports.0": 1 });

const Message = mongoose.model("message", messageSchema);

export default Message;
