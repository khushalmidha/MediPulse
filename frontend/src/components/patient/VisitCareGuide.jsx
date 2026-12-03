/* eslint-disable react/prop-types */
import { useState } from "react";
import { HeartHandshake } from "lucide-react";
import { Button, Card, Field } from "../ui";

export default function VisitCareGuide({ records }) {
  const [visitId, setVisitId] = useState("");
  const visits = records.filter(visit => visit.status === "completed" && !visit.familyMemberId
    && visit.clinicalSummary?.approvedAt && visit.clinicalSummary.plan?.trim());
  const selected = visits.find(visit => String(visit.id) === visitId);

  return <Card className="mp-stack">
    <h2 className="flex items-center gap-2"><HeartHandshake aria-hidden="true" size={22} /> MediPulse Care Guide</h2>
    <p>Review your clinician’s instructions from a completed visit, or browse general nutrition and movement resources.</p>
    {visits.length ? <Field label="Choose a visit">
      <select className="mp-input" value={selected ? visitId : ""} onChange={event => setVisitId(event.target.value)}>
        <option value="">Choose a visit to see its care plan</option>
        {visits.map(visit => <option key={visit.id} value={String(visit.id)}>
          {visit.title} · {visit.date ? new Date(visit.date).toLocaleDateString() : "Date unavailable"}
        </option>)}
      </select>
    </Field> : <p>Approved care plans from your visits will appear here when available.</p>}
    {selected && <section className="mp-stack" aria-label="Clinician-approved care plan">
      <h3>Your clinician’s care plan</h3>
      <p className="whitespace-pre-wrap break-words">{selected.clinicalSummary.plan}</p>
      <small>Approved on {new Date(selected.clinicalSummary.approvedAt).toLocaleDateString()}.</small>
    </section>}
    <div className="mp-actions">
      <a className="mp-button mp-button--secondary" href="https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-eatwell-guide/" target="_blank" rel="noreferrer">Balanced diet guide (NHS)</a>
      <a className="mp-button mp-button--secondary" href="https://www.nhs.uk/live-well/exercise/sitting-exercises/" target="_blank" rel="noreferrer">Chair exercise photos (NHS)</a>
    </div>
    <p>Follow your own care plan for any diet or activity restrictions. For severe or sudden symptoms, seek urgent medical care.</p>
    <Button to="/my-appointments" variant="secondary">Talk to a clinician</Button>
  </Card>;
}
