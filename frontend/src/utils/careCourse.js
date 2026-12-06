export const courseActivities = {
  movement: "Movement",
  grounding: "Mindfulness and grounding",
  "check-in": "Check-in or rest",
};

export const courseResources = {
  "seated-exercises": { activity: "movement", label: "NHS sitting exercises", href: "https://www.nhs.uk/live-well/exercise/sitting-exercises/" },
  "chair-pilates": { activity: "movement", label: "NHS chair-based Pilates on YouTube", href: "https://www.youtube.com/watch?v=r0jxM7oo0Xg" },
  "stress-grounding": { activity: "grounding", label: "WHO grounding guide and recordings", href: "https://www.who.int/publications/i/item/9789240003927" },
  breathing: { activity: "grounding", label: "NHS breathing guide", href: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/" },
};

export function newCourseSession() {
  return { title: "", activity: "check-in", minutes: 5, instructions: "", resource: "" };
}
