import CareCourseProgress from "../model/careCourseProgress.js";
import { accessError } from "./hospitalAccess.js";

export const bookingRewardPoints = 1000;
const discountMinor = 10000;

function rewardPrice(reservation, care) {
  if (process.env.CARE_BOOKING_REWARDS_ENABLED !== "true"
    || care.hospitalId || care.appointmentType !== "scheduled_online"
    || reservation.familyMemberId || reservation.currency !== "INR"
    || reservation.feeMinor <= discountMinor) return null;
  return { points: bookingRewardPoints, discountMinor, payableMinor: reservation.feeMinor - discountMinor };
}

export async function getBookingRewardOffer(reservation, care) {
  const price = rewardPrice(reservation, care);
  if (!price) return null;
  const progress = await CareCourseProgress.findById(reservation.user).select("points").lean();
  return progress?.points >= price.points ? price : null;
}

export async function redeemBookingReward(reservation, care, session) {
  const price = rewardPrice(reservation, care);
  if (!price) throw accessError(409, "This reservation is no longer eligible for a points discount.");
  const updated = await CareCourseProgress.updateOne({ _id: reservation.user, points: { $gte: price.points } },
    { $inc: { points: -price.points } }, { session });
  if (!updated.matchedCount) throw accessError(409, "You no longer have enough points. Refresh the reservation before confirming.");
  return price;
}

// The refund caller validates this booking and records restoration in the same transaction.
export async function restoreBookingReward(appointment, session) {
  const { rewardPoints } = appointment.feeSnapshot || {};
  if (!rewardPoints || appointment.payment?.rewardPointsRestoredAt) return {};
  const restored = await CareCourseProgress.updateOne({ _id: appointment.user }, { $inc: { points: rewardPoints } }, { session });
  if (!restored.matchedCount) throw accessError(409, "Booking points require reviewed reconciliation.");
  return { "payment.rewardPointsRestoredAt": new Date() };
}
