import express from "express";
import { accessError } from "./hospitalAccess.js";
import { getRedis } from "./redis.js";

export const maxChatAttachmentBytes = 4 * 1024 * 1024;
export const maxCallAttachmentBytes = 768 * 1024;
const has = (bytes, value, offset = 0) => bytes.subarray(offset, offset + value.length).equals(value);
const formats = {
  "image/jpeg": ["photo", bytes => has(bytes, Buffer.from([255, 216, 255]))],
  "image/png": ["photo", bytes => has(bytes, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))],
  "audio/webm": ["voice", bytes => has(bytes, Buffer.from([26, 69, 223, 163]))],
  "audio/ogg": ["voice", bytes => has(bytes, Buffer.from("OggS"))],
  "audio/mp4": ["voice", bytes => has(bytes, Buffer.from("ftyp"), 4)],
};

export const chatAttachmentFields = {
  attachmentKind: { type: String, enum: ["photo", "voice"] },
  attachmentMime: { type: String, select: false },
  attachmentBytes: { type: Buffer, select: false },
};

const supportedMime = req => req.get("content-type")?.split(";")[0].trim().toLowerCase();
const readRaw = express.raw({ type: () => true, limit: maxChatAttachmentBytes, inflate: false });
let concurrent = 0;
export function readChatAttachment(req, res, next) {
  if (!Object.hasOwn(formats, supportedMime(req))) return next(accessError(415, "Use JPEG, PNG or a supported voice recording"));
  if (concurrent >= 4) return next(accessError(429, "Too many uploads. Try again shortly."));
  concurrent++;
  res.once("close", () => { concurrent--; });
  readRaw(req, res, next);
}

export async function limitChatUploads(req, res, next) {
  const actor = req.staff || req.auth;
  const key = `chat-upload:${req.staff ? "staff" : actor.role}:${actor.id}:${Math.floor(Date.now() / 3600000)}`;
  const redis = getRedis();
  try {
    await redis.set(key, "0", "EX", 3600, "NX");
    if (await redis.incr(key) > 12) return next(accessError(429, "Hourly attachment limit reached"));
    next();
  } catch { next(accessError(503, "Attachment uploads are temporarily unavailable")); }
}

export function chatAttachment(req) {
  return validateChatAttachment(supportedMime(req), req.body);
}

export function validateChatAttachment(mime, bytes, max = maxChatAttachmentBytes) {
  const format = Object.hasOwn(formats, mime) ? formats[mime] : null;
  if (!format || !Buffer.isBuffer(bytes) || bytes.length > max || !format[1](bytes)) {
    throw accessError(415, "Attachment does not match its supported file type");
  }
  return { attachmentKind: format[0], attachmentMime: mime, attachmentBytes: bytes };
}

export function attachmentResponse(req, res, row) {
  if (!row?.attachmentBytes || !Object.hasOwn(formats, row.attachmentMime)) throw accessError(404, "Attachment not found");
  const bytes = Buffer.from(row.attachmentBytes);
  res.set({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Accept-Ranges": "bytes",
  }).type(row.attachmentMime);
  const range = req.get("range");
  if (!range) return res.send(bytes);
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(bytes.length - 1, Number(match[2])) : bytes.length - 1;
  if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start >= bytes.length || end < start) {
    return res.status(416).set("Content-Range", `bytes */${bytes.length}`).end();
  }
  return res.status(206).set("Content-Range", `bytes ${start}-${end}/${bytes.length}`).send(bytes.subarray(start, end + 1));
}
