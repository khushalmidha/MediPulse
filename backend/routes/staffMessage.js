import express from "express";
import validateStaff from "../middleware/validateStaff.js";
import { getStaffDirectory, listStaffMessages, markStaffMessagesRead } from "../controller/staffMessage.js";
import asyncHandler from "../middleware/asyncHandler.js";
import StaffMessage from "../model/staffMessage.js";
import { getIO } from "../socket.js";
import { canReadStaffMessage, emitStaffMessage, messageForStaff, prepareStaffMessage } from "../services/staffMessaging.js";
import { accessError, requireRecordId } from "../services/hospitalAccess.js";
import { attachmentResponse, chatAttachment, limitChatUploads, readChatAttachment } from "../services/chatAttachment.js";

const router = express.Router();

router.get("/", validateStaff, listStaffMessages);
router.get("/directory", validateStaff, getStaffDirectory);
router.patch("/read", validateStaff, markStaffMessagesRead);
router.post("/media", validateStaff, limitChatUploads, readChatAttachment, asyncHandler(async (req, res) => {
  const attachment = chatAttachment(req);
  const content = attachment.attachmentKind === "photo" ? "Photo" : "Voice note";
  const { conversationType, tokenId, departmentId, recipientStaffId } = req.query;
  const message = await prepareStaffMessage(req.staff, {
    hospitalId: req.staff.hospitalId, content, conversationType, tokenId, departmentId, recipientStaffId,
  });
  const saved = await StaffMessage.create({ ...message, ...attachment });
  const io = getIO();
  if (io) await emitStaffMessage(io, saved).catch(() => {});
  res.status(201).json({ item: messageForStaff(saved) });
}));
router.get("/media/:messageId", validateStaff, asyncHandler(async (req, res) => {
  const row = await StaffMessage.findOne({ _id: requireRecordId(req.params.messageId, "message"), hospitalId: req.staff.hospitalId });
  if (!row || !await canReadStaffMessage(req.staff, row)) throw accessError(404, "Attachment not found");
  const attachment = await StaffMessage.findById(row._id).select("+attachmentMime +attachmentBytes");
  attachmentResponse(req, res, attachment);
}));

export default router;
