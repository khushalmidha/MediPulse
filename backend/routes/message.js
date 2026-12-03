import asyncHandler from "../middleware/asyncHandler.js";
import { Router } from "express";
import userValidation from "../middleware/validateUser.js";
import { nosqlGuard } from "../middleware/nosqlGuard.js";
import { createMessage } from "../controller/message.js";
import { getIO } from "../socket.js";
import Message from "../model/message.js";
import { broadcastCommunity, createCommunityMessage, requireCommunityAccess } from "../services/communityAccess.js";
import { accessError, requireRecordId } from "../services/hospitalAccess.js";
import { attachmentResponse, chatAttachment, limitChatUploads, readChatAttachment } from "../services/chatAttachment.js";

const messageRouter = Router();

messageRouter.use(nosqlGuard);
messageRouter.post("/", userValidation, asyncHandler(createMessage));
messageRouter.post("/media/:communityId", userValidation, limitChatUploads, readChatAttachment, asyncHandler(async (req, res) => {
  const attachment = chatAttachment(req);
  const content = attachment.attachmentKind === "photo" ? "Photo" : "Voice note";
  const msg = await createCommunityMessage(req.params.communityId, content, req.auth, attachment);
  await broadcastCommunity(getIO(), req.params.communityId, "newMessage", msg).catch(() => {});
  res.status(201).json({ msg });
}));
messageRouter.get("/media/:communityId/:messageId", userValidation, asyncHandler(async (req, res) => {
  const community = await requireCommunityAccess(req.params.communityId, req.auth);
  const row = await Message.findOne({ _id: requireRecordId(req.params.messageId, "message"), community: community._id, isRemoved: { $ne: true } })
    .select("+attachmentMime +attachmentBytes");
  if (!row) throw accessError(404, "Attachment not found");
  attachmentResponse(req, res, row);
}));

export default messageRouter;
