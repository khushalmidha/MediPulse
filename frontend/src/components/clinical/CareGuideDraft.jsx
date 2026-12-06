/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";
import { Button, Field } from "../ui";
import { ExerciseIllustration } from "../patient/CareGuideSections";
import { careGuideSections, exerciseIllustrations } from "../../utils/careGuide";
import CareCourseDraft from "./CareCourseDraft";

export default function CareGuideDraft({ value, onChange, onCancel, soap, disabled }) {
  const editing = value !== null;
  const previousEditing = useRef(editing);
  const openButton = useRef(null);
  const symptomsField = useRef(null);
  useEffect(() => {
    if (previousEditing.current === editing || disabled) return;
    previousEditing.current = editing;
    (editing ? symptomsField : openButton).current?.focus();
  }, [editing, disabled]);

  if (!value) {
    return <Button ref={openButton} variant="secondary" disabled={disabled} onClick={() => onChange({ ...soap.careGuide })}>
      {soap.careGuide ? "Edit patient Care Guide" : "Add patient Care Guide"}
    </Button>;
  }
  return <div className="mp-stack min-w-0">
    <h4>Patient Care Guide</h4>
    <p>Use the consultation and relevant visit history to write instructions the patient can follow. Include any restrictions and when they should contact you.</p>
    {soap.assessment?.trim() && !value.symptoms && <Button variant="secondary" disabled={disabled}
      onClick={() => { symptomsField.current?.focus(); onChange({ ...value, symptoms: soap.assessment.slice(0, 1800) }); }}>
      Use SOAP assessment as a starting point
    </Button>}
    {careGuideSections.map(([key, label]) => <Field key={key} as="textarea" rows={3} label={label}
      ref={key === "symptoms" ? symptomsField : undefined}
      value={value[key] || ""} onChange={event => onChange({ ...value, [key]: event.target.value })}
      maxLength={1800} disabled={disabled} />)}
    <Field as="select" label="Exercise illustration" value={value.illustration || ""}
      onChange={event => onChange({ ...value, illustration: event.target.value })} disabled={disabled}>
      <option value="">No illustration</option>
      {exerciseIllustrations.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </Field>
    <ExerciseIllustration id={value.illustration} />
    {value.illustration && !value.movement?.trim() && <p role="status">Write movement instructions to include this illustration.</p>}
    <CareCourseDraft course={value.course} onChange={course => onChange({ ...value, course })} disabled={disabled} />
    <Button variant="secondary" disabled={disabled} onClick={onCancel}>Cancel Care Guide edit</Button>
  </div>;
}
