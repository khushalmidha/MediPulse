import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import { attachmentResponse, maxCallAttachmentBytes, validateChatAttachment } from "../services/chatAttachment.js";

const jpeg = Buffer.from([255, 216, 255, 219, 0, 1]);

test("attachments reject unsupported MIME, spoofed bytes, and oversized call payloads", () => {
  assert.equal(validateChatAttachment("image/jpeg", jpeg).attachmentKind, "photo");
  for (const [mime, bytes] of [
    ["image/svg+xml", Buffer.from("<svg/>")],
    ["image/jpeg", Buffer.from("<html>")],
    ["constructor", jpeg],
    ["image/jpeg", Buffer.concat([jpeg, Buffer.alloc(maxCallAttachmentBytes)])],
  ]) assert.throws(() => validateChatAttachment(mime, bytes, maxCallAttachmentBytes), { status: 415 });
});

test("private attachment range responses support playback and reject invalid offsets", async t => {
  const app = express();
  const row = validateChatAttachment("image/jpeg", jpeg);
  app.get("/attachment", (req, res) => attachmentResponse(req, res, row));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}/attachment`;
  const range = await fetch(url, { headers: { Range: "bytes=1-3" } });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get("content-range"), "bytes 1-3/6");
  assert.equal(range.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(Buffer.from(await range.arrayBuffer()), jpeg.subarray(1, 4));
  const invalid = await fetch(url, { headers: { Range: "bytes=6-" } });
  assert.equal(invalid.status, 416);
});
