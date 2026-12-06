import express from "express";
import {
  addFamilyMember,
  getFamilyMembers,
  getHealthTimeline,
  getVisitedHospitals,
  removeFamilyMember,
  getVisitPacket,
  patientCareCourse,
} from "../controller/patientPortal.js";
import validateUser from "../middleware/validateUser.js";

const patientPortalRouter = express.Router();

patientPortalRouter.get("/me/health-timeline", validateUser, getHealthTimeline);
patientPortalRouter.get("/me/hospitals", validateUser, getVisitedHospitals);
patientPortalRouter.get("/me/family", validateUser, getFamilyMembers);
patientPortalRouter.post("/me/family", validateUser, addFamilyMember);
patientPortalRouter.delete("/me/family/:memberId", validateUser, removeFamilyMember);
patientPortalRouter.get("/me/visits/:id/packet", validateUser, getVisitPacket);
patientPortalRouter.get("/me/care-courses/:type/:id", validateUser, patientCareCourse);
patientPortalRouter.post("/me/care-courses/:type/:id/check-ins", validateUser, patientCareCourse);

export default patientPortalRouter;
