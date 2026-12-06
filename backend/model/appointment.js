import mongoose from "mongoose";
import { careGuideSchema } from "../services/careGuide.js";

const appointmentSchema = new mongoose.Schema(
  {
    practiceType: { type: String, enum: ["hospital", "independent"] },
    appointmentType: { type: String, enum: ["scheduled_online", "online_opd", "hospital_in_person"] },
    scheduleReservationId: mongoose.Schema.Types.ObjectId, scheduleSessionId: mongoose.Schema.Types.ObjectId,
    scheduledStart: Date, scheduledEnd: Date, checkedInAt: Date,
    admissionState: { type: String, enum: ["reserved", "arrived"] },
    feeSnapshot: { amountMinor: Number, currency: String, demo: Boolean, rewardPoints: Number, rewardDiscountMinor: Number },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital" },
    queueKey: String, practiceKey: String, serviceDate: String, sessionId: String, timezone: String,
    personKey: String, revision: { type: Number, default: 0 },
    bookingOperationId: mongoose.Schema.Types.ObjectId,
    opdTokenId: { type: mongoose.Schema.Types.ObjectId, ref: "OpdToken" },
    visitMode: { type: String, enum: ["in_person", "online"], default: "online" },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "doctor",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true,
    },
    familyMemberId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    roomId: {
      type: String,
      required: true,
    },
    doctorCopilot: { lastPrompt: String, lastSuggestion: String, updatedAt: Date }, status: {
      type: String,
      enum: ["booking", "queued", "active", "completed", "cancelled", "refund_pending"],
      default: "queued",
      index: true,
    },
    consultationDeadline: Date, refundDueAt: Date,
    startedAt: {
      type: Date,
    },
    endedAt: {
      type: Date,
    },
    endedBy: {
      type: String,
      enum: ["doctor", "system"],
    },
    endedReason: {
      type: String,
      enum: ["doctor-ended", "auto-timeout", "refunded", "cancelled"],
    },
    clinicalHistory: { type: [mongoose.Schema.Types.Mixed], default: undefined, select: false },
    doctorNotes: {
      type: String,
      default: "",
    },
    draftNotes: {
      type: String,
      default: "",
    },
    followUp: {
      scheduledDate: Date,
      notes: { type: String, default: "" },
      status: {
        type: String,
        enum: ["none", "recommended", "scheduled", "completed"],
        default: "none",
      },
    },
    receiptText: {
      type: String,
      default: "",
    },
    receiptGeneratedAt: {
      type: Date,
    },
    aiConsent: {
      type: Boolean,
      default: true,
    },
    voiceConsentRecorded: {
      type: Boolean,
      default: false,
    },
    voiceConsentTimestamp: {
      type: Date,
    },
    voiceConsentKeywords: {
      type: [String],
      default: [],
    },
    patientBrief: {
      chiefComplaint: String,
      symptomDuration: String,
      severity: {
        type: String,
        enum: ["mild", "moderate", "severe"],
      },
      relevantHistory: String,
      urgencyLevel: {
        type: String,
        enum: ["ROUTINE", "URGENT", "EMERGENCY"],
      },
      agentSummary: String,
      generatedAt: Date,
      conversationTurns: Number,
      predictedDisease: String,
      isDraft: { type: Boolean, default: true },
      disclaimer: String,
      provenance: { type: mongoose.Schema.Types.Mixed },
    },
    soapNote: {
      version: { type: Number, min: 1 },
      sourceNotesHash: String,
      markdown: String,
      subjective: String,
      objective: String,
      assessment: String,
      plan: String,
      careGuide: { type: careGuideSchema, select: false },
      generatedAt: Date,
      generatedBy: String,
      isDraft: { type: Boolean, default: true },
      clinicianApproved: { type: Boolean, default: false },
      approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor" },
      approvedAt: Date,
      disclaimer: String,
      provenance: { type: mongoose.Schema.Types.Mixed },
    },
    payment: {
      nextRecoveryAt: Date,
      rewardPointsRestoredAt: Date,
      refundState: { type: String, enum: ["processing", "completed"] },
      provider: {
        type: String,
        enum: ["wallet"],
        default: "wallet",
      },
      orderId: {
        type: String,
      },
      paymentId: {
        type: String,
      },
      amountMinor: Number,
      amount: {
        type: Number,
      },
      currency: {
        type: String,
      },
      paidAt: {
        type: Date,
      },
      refundId: {
        type: String,
      },
      refundedAt: {
        type: Date,
      },
    },
  },
  {
    timestamps: true,
    autoIndex: false,
  },
);

appointmentSchema.index({ "payment.orderId": 1 }, { unique: true, sparse: true });
appointmentSchema.index(
  { queueKey: 1, personKey: 1 },
  {
    unique: true,
    name: "queue_live_appointment_p03",
    partialFilterExpression: { queueKey: { $type: "string" }, status: { $in: ["booking", "queued", "active", "refund_pending"] } },
  }
);

appointmentSchema.index({ queueKey: 1 }, { unique: true, name: "queue_active_appointment_p03", partialFilterExpression: { queueKey: { $type: "string" }, status: "active" } });


appointmentSchema.index({ status: 1, consultationDeadline: 1 }, { name: "p06_consultation_deadline" });
appointmentSchema.index({ status: 1, refundDueAt: 1 }, { name: "p06_refund_deadline" });

const Appointment = mongoose.model("appointment", appointmentSchema);
export default Appointment;
