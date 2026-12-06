import mongoose from "mongoose";

const sections = ["symptoms", "nutrition", "movement", "selfCare"];
const illustrationIds = ["chair-squat", "single-leg-heel-raise"];
const textLimit = 1800;
const sessionActivities = ["movement", "grounding", "check-in"];
const sessionResources = ["seated-exercises", "chair-pilates", "stress-grounding", "breathing"];
const resourcesByActivity = {
  movement: ["seated-exercises", "chair-pilates"],
  grounding: ["stress-grounding", "breathing"],
  "check-in": [],
};

const courseSession = new mongoose.Schema({
  title: { type: String, maxlength: 100 },
  activity: { type: String, enum: sessionActivities },
  minutes: { type: Number, min: 1, max: 45 },
  instructions: { type: String, maxlength: 600 },
  resource: { type: String, enum: sessionResources },
}, { _id: false });

const courseSchema = new mongoose.Schema({
  title: { type: String, maxlength: 100 },
  sessions: { type: [courseSession], default: undefined },
}, { _id: false });

export const careGuideSchema = new mongoose.Schema({
  ...Object.fromEntries(sections.map(key => [key, { type: String, maxlength: textLimit }])),
  illustration: { type: String, enum: illustrationIds },
  course: courseSchema,
}, { _id: false });

function courseError(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function reviewedCourse(course) {
  if (!course || typeof course !== "object" || Array.isArray(course)
    || Object.keys(course).some(key => !["title", "sessions"].includes(key))
    || typeof course.title !== "string" || !course.title.trim() || course.title.length > 100
    || !Array.isArray(course.sessions) || course.sessions.length < 1 || course.sessions.length > 14) {
    throw courseError("Enter a course title and between 1 and 14 daily sessions.");
  }
  const sessions = course.sessions.map((session, index) => {
    if (!session || typeof session !== "object" || Array.isArray(session)
      || Object.keys(session).some(key => !["title", "activity", "minutes", "instructions", "resource"].includes(key))
      || !sessionActivities.includes(session.activity)
      || typeof session.title !== "string" || !session.title.trim() || session.title.length > 100
      || !Number.isInteger(session.minutes) || session.minutes < 1 || session.minutes > 45
      || typeof session.instructions !== "string" || !session.instructions.trim() || session.instructions.length > 600) {
      throw courseError(`Day ${index + 1} needs a title, activity, duration and patient instructions.`);
    }
    if (session.resource !== undefined && session.resource !== "" && !resourcesByActivity[session.activity].includes(session.resource)) {
      throw courseError(`Choose a listed resource for the activity on day ${index + 1}.`);
    }
    const { activity, minutes, resource } = session;
    return { title: session.title.trim(), activity, minutes, instructions: session.instructions.trim(), ...(resource && { resource }) };
  });
  return { title: course.title.trim(), sessions };
}

export function reviewedCareGuideFields(body, noteVersion) {
  if (body.careGuide === undefined) return {};
  const guide = body.careGuide;
  if (body.careGuideReviewed !== true || !guide || typeof guide !== "object" || Array.isArray(guide)) {
    throw Object.assign(new Error("Review the exact patient Care Guide before approving it."), { status: 400 });
  }
  if (Object.keys(guide).some(key => key !== "illustration" && key !== "course" && !sections.includes(key))) {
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
  if (guide.course != null) content.course = reviewedCourse(guide.course);
  return {
    "soapNote.version": noteVersion + 1,
    "soapNote.careGuide": Object.keys(content).length ? content : null,
  };
}
