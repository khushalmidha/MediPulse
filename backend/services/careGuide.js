import mongoose from "mongoose";

const sections = ["symptoms", "nutrition", "movement", "selfCare"];
const illustrationIds = ["chair-squat", "single-leg-heel-raise"];
const textLimit = 1800;

export const careGuideSchema = new mongoose.Schema({
  ...Object.fromEntries(sections.map(key => [key, { type: String, maxlength: textLimit }])),
  illustration: { type: String, enum: illustrationIds },
}, { _id: false });

export function reviewedCareGuideFields(body, noteVersion) {
  if (body.careGuide === undefined) return {};
  const guide = body.careGuide;
  if (body.careGuideReviewed !== true || !guide || typeof guide !== "object" || Array.isArray(guide)) {
    throw Object.assign(new Error("Review the exact patient Care Guide before approving it."), { status: 400 });
  }
  if (Object.keys(guide).some(key => key !== "illustration" && !sections.includes(key))) {
    throw Object.assign(new Error("Invalid Care Guide section."), { status: 400 });
  }
  const content = {};
  for (const key of sections) {
    const value = guide[key] ?? "";
    if (typeof value !== "string" || value.length > textLimit) {
      throw Object.assign(new Error("Each Care Guide section must be text of at most 1800 characters."), { status: 400 });
    }
    if (value.trim()) content[key] = value.trim();
  }
  if (guide.illustration !== undefined && guide.illustration !== "") {
    if (!content.movement || !illustrationIds.includes(guide.illustration)) {
      throw Object.assign(new Error("Choose a listed illustration and include the patient's movement instructions."), { status: 400 });
    }
    content.illustration = guide.illustration;
  }
  return {
    "soapNote.version": noteVersion + 1,
    "soapNote.careGuide": Object.keys(content).length ? content : null,
  };
}
