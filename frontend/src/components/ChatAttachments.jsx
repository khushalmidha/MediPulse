/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Camera, Mic, Square, X } from "lucide-react";
import "./chatAttachments.css";

const maxBytes = 4 * 1024 * 1024;
const voiceTypes = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

export function ChatAttachment({ kind, src, blob }) {
  const [objectUrl, setObjectUrl] = useState("");
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  const media = src || objectUrl;
  if (!media) return null;
  if (kind === "photo") return <img className="mp-chat-photo" src={media} alt="Photo shared in chat" loading="lazy" />;
  if (kind === "voice") return <audio className="mp-chat-audio" src={media} controls preload="none" aria-label="Voice note" />;
  return null;
}

export function ChatAttachmentComposer({ endpoint, params, onSent, disabled, onSend, byteLimit = maxBytes }) {
  const [draft, setDraft] = useState(null);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef(null);
  const recorder = useRef(null);
  const stream = useRef(null);
  const limit = useRef(null);
  const disposed = useRef(false);
  const upload = useRef(null);

  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      upload.current?.abort();
      clearTimeout(limit.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach(track => track.stop());
    };
  }, []);
  const select = file => {
    if (!file?.size || file.size > byteLimit) {
      setError(`Choose an attachment up to ${byteLimit === maxBytes ? "4 MB" : "768 KB"}.`);
      return;
    }
    setDraft(file);
    setError("");
  };

  const record = async () => {
    if (recording) { recorder.current?.stop(); return; }
    setError("");
    setBusy(true);
    try {
      const mimeType = voiceTypes.find(type => globalThis.MediaRecorder?.isTypeSupported(type));
      if (!mimeType || !navigator.mediaDevices?.getUserMedia) throw new Error("Voice recording is unavailable in this browser.");
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (disposed.current) { audio.getTracks().forEach(track => track.stop()); return; }
      stream.current = audio;
      const current = new MediaRecorder(audio, { mimeType, audioBitsPerSecond: 64000 });
      recorder.current = current;
      const chunks = [];
      current.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      current.onerror = () => {
        audio.getTracks().forEach(track => track.stop());
        clearTimeout(limit.current);
        if (!disposed.current) { setError("Voice recording failed. Try again."); setRecording(false); }
      };
      current.onstop = () => {
        clearTimeout(limit.current);
        audio.getTracks().forEach(track => track.stop());
        if (!disposed.current) {
          setRecording(false);
          select(new Blob(chunks, { type: mimeType.split(";")[0] }));
        }
      };
      current.start();
      setRecording(true);
      limit.current = setTimeout(() => { if (current.state === "recording") current.stop(); }, 60000);
    } catch (failure) {
      stream.current?.getTracks().forEach(track => track.stop());
      if (!disposed.current) setError(failure.message || "Could not access the microphone.");
    } finally { if (!disposed.current) setBusy(false); }
  };

  const send = async () => {
    if (!draft || busy || disabled) return;
    const controller = new AbortController();
    upload.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = onSend ? await onSend(draft, controller.signal) : (await axios.post(endpoint, draft, {
        params, signal: controller.signal, withCredentials: true, headers: { "Content-Type": draft.type },
      })).data;
      if (!disposed.current) { setDraft(null); onSent?.(result); }
    } catch (failure) {
      if (!disposed.current) setError(failure.response?.data?.message || failure.message || "Could not send the attachment. Try again.");
    } finally { if (!disposed.current) setBusy(false); }
  };

  return <div className="mp-chat-attachments">
    <input ref={fileInput} type="file" accept="image/jpeg,image/png" hidden onChange={event => {
      const file = event.target.files?.[0];
      if (file && ["image/jpeg", "image/png"].includes(file.type)) select(file);
      else if (file) setError("Choose a JPEG or PNG photo.");
      event.target.value = "";
    }} />
    <div className="mp-chat-attachment-actions">
      <button type="button" className="mp-button mp-button--secondary" disabled={disabled || busy || recording} onClick={() => fileInput.current?.click()}><Camera size={16} /> Add photo</button>
      <button type="button" className="mp-button mp-button--secondary" disabled={disabled || busy} onClick={record}>
        {recording ? <Square size={16} /> : <Mic size={16} />}{recording ? "Stop recording" : "Voice note"}
      </button>
      {draft && !recording && <>
        <button type="button" className="mp-button mp-button--primary" disabled={disabled || busy} onClick={send}>{busy ? "Sending…" : "Send attachment"}</button>
        <button type="button" className="mp-button mp-button--ghost" aria-label="Remove attachment" disabled={busy} onClick={() => setDraft(null)}><X size={18} /></button>
      </>}
    </div>
    {draft && !recording && <ChatAttachment blob={draft} kind={draft.type.startsWith("image/") ? "photo" : "voice"} />}
    {recording && <p role="status">Recording voice note, up to 60 seconds.</p>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
