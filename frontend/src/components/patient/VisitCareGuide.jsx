/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { HeartHandshake, Volume2 } from "lucide-react";
import { Button, Card, Field } from "../ui";
import CareGuideSections from "./CareGuideSections";
import VisitCareCourse from "./VisitCareCourse";
import { careGuideSections } from "../../utils/careGuide";

export default function VisitCareGuide({ records, owner }) {
  const [visitId, setVisitId] = useState("");
  const [voices, setVoices] = useState([]);
  const visits = records.filter(visit => visit.status === "completed" && !visit.familyMemberId
    && visit.clinicalSummary?.approvedAt && (visit.clinicalSummary.plan?.trim() || visit.clinicalSummary.careGuide));
  const selected = visits.find(visit => String(visit.id) === visitId);
  const summary = selected?.clinicalSummary;
  const spokenPlan = [summary?.plan, ...careGuideSections
    .filter(([key]) => summary?.careGuide?.[key])
    .map(([key, label]) => `${label}. ${summary.careGuide[key]}`)].filter(Boolean).join("\n\n");
  useEffect(() => {
    const speech = globalThis.speechSynthesis;
    if (!speech) return;
    const update = () => setVoices(speech.getVoices().filter(voice => voice.localService));
    update();
    speech.addEventListener("voiceschanged", update);
    return () => speech.removeEventListener("voiceschanged", update);
  }, []);
  useEffect(() => () => globalThis.speechSynthesis?.cancel(), [spokenPlan, selected?.id]);

  const readPlan = () => {
    const voice = voices.find(item => item.lang === navigator.language) || voices[0];
    if (!voice || !spokenPlan) return;
    const speech = new SpeechSynthesisUtterance(spokenPlan);
    speech.voice = voice;
    speech.lang = voice.lang;
    globalThis.speechSynthesis.cancel();
    globalThis.speechSynthesis.speak(speech);
  };

  return <Card className="mp-stack min-w-0">
    <h2 className="flex items-center gap-2"><HeartHandshake className="shrink-0" aria-hidden="true" size={22} /> Medi, your Care Guide</h2>
    <p>Review your clinician’s instructions from a completed visit, or browse general nutrition and movement resources.</p>
    {visits.length ? <Field as="select" label="Choose a visit" value={selected ? visitId : ""} onChange={event => setVisitId(event.target.value)}>
        <option value="">Choose a visit to see its care plan</option>
        {visits.map(visit => <option key={visit.id} value={String(visit.id)}>
          {visit.title} · {visit.date ? new Date(visit.date).toLocaleDateString() : "Date unavailable"}
        </option>)}
    </Field> : <p>Approved care plans from your visits will appear here when available.</p>}
    {selected && <section className="mp-stack min-w-0" aria-label="Clinician-approved care plan">
      <h3>Your clinician’s care plan</h3>
      {summary.plan && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{summary.plan}</p>}
      <CareGuideSections guide={summary.careGuide} />
      {summary.careGuide?.course?.sessions?.length > 0 && <VisitCareCourse
        key={`${selected.type}:${selected.id}:${summary.version}`} visit={selected} owner={owner} />}
      <small>Approved on {new Date(summary.approvedAt).toLocaleDateString()}.</small>
      {voices.length > 0 && <div className="mp-actions">
        <Button variant="secondary" onClick={readPlan}><Volume2 className="shrink-0" size={18} aria-hidden="true" /> Read plan aloud</Button>
        <Button variant="secondary" onClick={() => globalThis.speechSynthesis.cancel()}>Stop reading</Button>
      </div>}
    </section>}
    <div className="mp-actions">
      <a className="mp-button mp-button--secondary" href="https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-eatwell-guide/" target="_blank" rel="noreferrer">Balanced diet guide (NHS)</a>
      <a className="mp-button mp-button--secondary" href="https://www.nhs.uk/live-well/exercise/sitting-exercises/" target="_blank" rel="noreferrer">Chair exercise photos (NHS)</a>
    </div>
    <p>Follow your own care plan for any diet or activity restrictions. For severe or sudden symptoms, seek urgent medical care.</p>
    <div className="mp-actions">
      <Button to="/my-appointments" variant="secondary">My appointments</Button>
      <Button to="/doctors?specialty=Psychiatry" variant="secondary">Find mental health care</Button>
      <a href="https://telemanas.mohfw.gov.in/services" target="_blank" rel="noreferrer">Mental health support in India</a>
    </div>
  </Card>;
}
