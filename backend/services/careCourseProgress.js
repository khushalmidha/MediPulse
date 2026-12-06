import CareCourseProgress from "../model/careCourseProgress.js";
import { moneyTransaction } from "./moneyTransaction.js";
import { accessError } from "./hospitalAccess.js";

const checkInPoints = 100;
const courseBonus = 300;
const timeZone = "Asia/Kolkata";
const dayFormatter = new Intl.DateTimeFormat("sv-SE", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });

export function careCourseView(progress, course, now) {
  const checkIns = progress?.checkIns || [];
  const date = dayFormatter.format(now);
  const logged = checkIns.filter(row => row.courseKey === course.key && row.version === course.version);
  const nextDay = logged.length < course.length ? logged.length + 1 : null;
  return {
    points: progress?.points || 0,
    checkIns: logged.map(({ day, outcome, date }) => ({ day, outcome, date })),
    nextDay,
    canCheckIn: nextDay !== null && !checkIns.some(row => row.date === date),
    timeZone,
  };
}

export async function getCareCourseProgress(patientId, loadCourse, now = new Date()) {
  const course = await loadCourse();
  const progress = await CareCourseProgress.findById(patientId).lean();
  return careCourseView(progress, course, now);
}

export async function recordCareCourseCheckIn(patientId, loadCourse, { day, outcome }, now = new Date()) {
  if (!Number.isSafeInteger(day) || day < 1 || !["practiced", "rested"].includes(outcome)) {
    throw accessError(400, "Choose a course day and a valid check-in.");
  }
  return moneyTransaction(async session => {
    const course = await loadCourse(session);
    const existing = await CareCourseProgress.findById(patientId).session(session);
    const view = careCourseView(existing, course, now);
    const prior = view.checkIns.find(row => row.day === day);
    if (prior?.outcome === outcome) return view;
    if (day !== view.nextDay || !view.canCheckIn) throw accessError(409, "Refresh your course. One check-in is available each day.");

    const progress = existing || new CareCourseProgress({ _id: patientId });
    progress.checkIns.push({ courseKey: course.key, version: course.version, day, outcome, date: dayFormatter.format(now) });
    progress.points += checkInPoints;
    if (day === course.length && course.length >= 7 && !progress.bonuses.includes(course.key)) {
      progress.points += courseBonus;
      progress.bonuses.push(course.key);
    }
    await progress.save({ session });
    return careCourseView(progress, course, now);
  });
}
