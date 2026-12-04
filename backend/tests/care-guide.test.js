import test from "node:test";
import assert from "node:assert/strict";
import Appointment from "../model/appointment.js";
import OpdToken from "../model/opdToken.js";
import { reviewedCareGuideFields } from "../services/careGuide.js";

test("Care Guide writes only validated, reviewed text as a new approved SOAP version", () => {
  assert.deepEqual(reviewedCareGuideFields({}, 4), {});
  assert.deepEqual(reviewedCareGuideFields({
    careGuideReviewed: true,
    careGuide: { movement: "  Synthetic reviewed movement  ", selfCare: "", illustration: "chair-squat" },
  }, 4), {
    "soapNote.version": 5,
    "soapNote.careGuide": { movement: "Synthetic reviewed movement", illustration: "chair-squat" },
  });
  assert.equal(reviewedCareGuideFields({ careGuideReviewed: true, careGuide: {} }, 5)["soapNote.careGuide"], null);
});

test("Care Guide rejects missing attestation, oversized text and detached or arbitrary illustrations", () => {
  assert.throws(() => reviewedCareGuideFields({ careGuide: { nutrition: "Synthetic plan" } }, 1), { status: 400 });
  for (const careGuide of [
    { symptoms: "x".repeat(1801) },
    { nutrition: 1 },
    { illustration: "chair-squat" },
    { movement: "Synthetic movement", illustration: "https://example.invalid/image" },
  ]) {
    assert.throws(() => reviewedCareGuideFields({ careGuideReviewed: true, careGuide }, 1), { status: 400 });
  }
});

test("ordinary clinical projections exclude Care Guide text and historical versions", () => {
  for (const Model of [Appointment, OpdToken]) {
    const query = Model.findOne({});
    query._applyPaths();
    assert.equal(query.projection()["soapNote.careGuide"], 0);
    assert.equal(query.projection().clinicalHistory, 0);
  }
});
