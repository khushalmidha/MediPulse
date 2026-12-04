/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { HeartHandshake, Volume2 } from "lucide-react";
import { Button, Card, Field } from "../ui";

export default function VisitCareGuide({ records }) {
  const [visitId, setVisitId] = useState("");
  const [voices, setVoices] = useState([]);
  const visits = records.filter(visit => visit.status === "completed" && !visit.familyMemberId
    && visit.clinicalSummary?.approvedAt && visit.clinicalSummary.plan?.trim());
  const selected = visits.find(visit => String(visit.id) === visitId);
  useEffect(() => {
    const speech = globalThis.speechSynthesis;
    if (!speech) return;
    const update = () => setVoices(speech.getVoices().filter(voice => voice.localService));
    update();
    speech.addEventListener("voiceschanged", update);
    return () => speech.removeEventListener("voiceschanged", update);
  }, []);
  useEffect(() => () => globalThis.speechSynthesis?.cancel(), [selected?.clinicalSummary.plan]);

  const readPlan = () => {
    const voice = voices.find(item => item.lang === navigator.language) || voices[0];
    if (!voice || !selected) return;
    const speech = new SpeechSynthesisUtterance(selected.clinicalSummary.plan);
    speech.voice = voice;
    speech.lang = voice.lang;
    globalThis.speechSynthesis.cancel();
    globalThis.speechSynthesis.speak(speech);
  };

  return <Card className="mp-stack">
    <h2 className="flex items-center gap-2"><HeartHandshake aria-hidden="true" size={22} /> Medi, your Care Guide</h2>
    <p>Review your clinician’s instructions from a completed visit, or browse general nutrition and movement resources.</p>
    {visits.length ? <Field as="select" label="Choose a visit" value={selected ? visitId : ""} onChange={event => setVisitId(event.target.value)}>
        <option value="">Choose a visit to see its care plan</option>
        {visits.map(visit => <option key={visit.id} value={String(visit.id)}>
          {visit.title} · {visit.date ? new Date(visit.date).toLocaleDateString() : "Date unavailable"}
        </option>)}
    </Field> : <p>Approved care plans from your visits will appear here when available.</p>}
    {selected && <section className="mp-stack" aria-label="Clinician-approved care plan">
      <h3>Your clinician’s care plan</h3>
      <p className="whitespace-pre-wrap break-words">{selected.clinicalSummary.plan}</p>
      <small>Approved on {new Date(selected.clinicalSummary.approvedAt).toLocaleDateString()}.</small>
      {voices.length > 0 && <div className="mp-actions">
        <Button variant="secondary" onClick={readPlan}><Volume2 size={18} aria-hidden="true" /> Read plan aloud</Button>
        <Button variant="secondary" onClick={() => globalThis.speechSynthesis.cancel()}>Stop reading</Button>
      </div>}
    </section>}
    <div className="mp-actions">
      <a className="mp-button mp-button--secondary" href="https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-eatwell-guide/" target="_blank" rel="noreferrer">Balanced diet guide (NHS)</a>
      <a className="mp-button mp-button--secondary" href="https://www.nhs.uk/live-well/exercise/sitting-exercises/" target="_blank" rel="noreferrer">Chair exercise photos (NHS)</a>
    </div>
    <p>Follow your own care plan for any diet or activity restrictions. For severe or sudden symptoms, seek urgent medical care.</p>
    <Button to="/my-appointments" variant="secondary">Talk to a clinician</Button>
  </Card>;
}
