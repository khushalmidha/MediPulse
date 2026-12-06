/* eslint-disable react/prop-types */
import { useId, useRef } from "react";
import { Button, Field } from "../ui";
import { courseActivities, courseResources, newCourseSession } from "../../utils/careCourse";

export default function CareCourseDraft({ course, onChange, disabled }) {
  const focusId = useId();
  const pendingFocus = useRef(null);
  const focusAfterChange = target => { pendingFocus.current = target; };
  const focusControl = (target, node) => {
    if (node && pendingFocus.current === target) {
      pendingFocus.current = null;
      node.focus();
    }
  };
  if (!course) return <div ref={node => focusControl("add-course", node?.querySelector("button"))}><Button disabled={disabled} variant="secondary"
    onClick={() => { focusAfterChange("title"); onChange({ title: "", sessions: [newCourseSession()] }); }}>Add daily course</Button></div>;

  const changeDay = (index, fields) => onChange({
    ...course,
    sessions: course.sessions.map((session, position) => position === index ? { ...session, ...fields } : session),
  });
  return <fieldset disabled={disabled} className="mp-stack min-w-0 border-0 p-0">
    <legend>Daily care course</legend>
    <p className="mp-field-hint">Review each day for this patient. Include rest and follow-up instructions when appropriate.</p>
    <div ref={node => focusControl("title", node?.querySelector("input"))}>
      <Field label="Course title" value={course.title} maxLength={100}
        onChange={event => onChange({ ...course, title: event.target.value })} />
    </div>
    {course.sessions.map((session, index) => <details key={session.draftId ?? index} className="min-w-0">
      <summary className="[overflow-wrap:anywhere]" ref={node => focusControl(index, node)}>Day {index + 1}{session.title ? ` · ${session.title}` : ""}</summary>
      <div className="mp-stack min-w-0">
        <Field label={`Day ${index + 1} title`} value={session.title} maxLength={100}
          onChange={event => changeDay(index, { title: event.target.value })} />
        <Field as="select" label="Activity" value={session.activity}
          onChange={event => changeDay(index, { activity: event.target.value, resource: "" })}>
          {Object.entries(courseActivities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </Field>
        <Field type="number" label="Session length in minutes" min={1} max={45} value={session.minutes}
          onChange={event => changeDay(index, { minutes: event.target.value === "" ? "" : Number(event.target.value) })} />
        <Field as="textarea" rows={3} label="Patient instructions" value={session.instructions} maxLength={600}
          onChange={event => changeDay(index, { instructions: event.target.value })} />
        {session.activity !== "check-in" && <Field as="select" label="Optional resource" value={session.resource || ""}
          onChange={event => changeDay(index, { resource: event.target.value })}>
          <option value="">Choose a resource</option>
          {Object.entries(courseResources).filter(([, item]) => item.activity === session.activity)
            .map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
        </Field>}
        {course.sessions.length > 1 && <Button variant="secondary" onClick={() => { focusAfterChange(Math.min(index, course.sessions.length - 2)); onChange({
          ...course, sessions: course.sessions.filter((_, position) => position !== index),
        }); }}>Remove day {index + 1}</Button>}
      </div>
    </details>)}
    <div className="mp-actions flex-wrap">
      <Button variant="secondary" disabled={course.sessions.length >= 14}
        onClick={() => { focusAfterChange(course.sessions.length); onChange({ ...course, sessions: [...course.sessions, { ...newCourseSession(), draftId: `${focusId}-${crypto.randomUUID()}` }] }); }}>Add a day</Button>
      <Button variant="secondary" onClick={() => { focusAfterChange("add-course"); onChange(null); }}>Remove course</Button>
    </div>
  </fieldset>;
}
