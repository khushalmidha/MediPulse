/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import axios from "axios";
import { Banner, Button, LoadingState } from "../ui";
import { Feedback } from "../account/AccountUI";
import { useCareResource } from "../../hooks/useCareResource";
import useFormTask from "../../hooks/useFormTask";
import { BACKEND_URL } from "../../utils";
import { courseActivities, courseResources } from "../../utils/careCourse";

function SessionTimer({ minutes }) {
  const [until, setUntil] = useState(null);
  const [remaining, setRemaining] = useState(minutes * 60);
  useEffect(() => {
    if (!until) return undefined;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) setUntil(null);
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [until]);
  const timerText = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
  return <div className="mp-actions flex-wrap">
    <span role="timer" aria-label="Optional session timer">{timerText}</span>
    <Button variant="secondary" onClick={() => {
      if (until) { setUntil(null); return; }
      const seconds = remaining || minutes * 60;
      setRemaining(seconds);
      setUntil(Date.now() + seconds * 1000);
    }}>{until ? "Pause timer" : remaining && remaining !== minutes * 60 ? "Resume timer" : "Start timer"}</Button>
  </div>;
}

export default function VisitCareCourse({ visit, owner }) {
  const { version, careGuide: { course } } = visit.clinicalSummary;
  const path = `/api/patients/me/care-courses/${visit.type}/${encodeURIComponent(visit.id)}`;
  const resource = useCareResource(path + `?version=${version}`, owner);
  const task = useFormTask();
  const progress = resource.data;
  if (resource.error) return <Banner action={<Button variant="secondary" onClick={resource.refresh}>Retry course</Button>}>{resource.error}</Banner>;
  if (!progress) return <LoadingState>Loading your course…</LoadingState>;

  const current = progress.nextDay === null ? null : course.sessions[progress.nextDay - 1];
  const selectedResource = courseResources[current?.resource];
  const record = (outcome) => task.run(signal => axios.post(BACKEND_URL + path + "/check-ins", {
    version, day: progress.nextDay, outcome,
  }, { signal, withCredentials: true }), () => resource.refresh());

  return <section className="mp-stack min-w-0" aria-label="Daily care course">
    <h4 className="[overflow-wrap:anywhere]">{course.title}</h4>
    <p>{progress.checkIns.length} of {course.sessions.length} days checked in · {progress.points.toLocaleString()} points</p>
    <progress className="w-full max-w-full" value={progress.checkIns.length} max={course.sessions.length} aria-label="Days checked in" />
    <details>
      <summary>Course schedule</summary>
      <ol className="mp-stack min-w-0">
        {course.sessions.map((session, index) => {
          const log = progress.checkIns.find(row => row.day === index + 1);
          return <li key={index} className="[overflow-wrap:anywhere]">Day {index + 1} · {session.title}{log && (log.outcome === "rested" ? " · Rest logged" : " · Practice logged")}</li>;
        })}
      </ol>
    </details>
    {current ? <div className="mp-stack min-w-0">
      <h5 className="[overflow-wrap:anywhere]">Day {progress.nextDay} · {current.title}</h5>
      <p>{courseActivities[current.activity]} · {current.minutes} min</p>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{current.instructions}</p>
      {selectedResource && <a className="[overflow-wrap:anywhere]" href={selectedResource.href} target="_blank" rel="noreferrer">{selectedResource.label}</a>}
      <SessionTimer key={progress.nextDay} minutes={current.minutes} />
      {progress.canCheckIn ? <div className="mp-actions flex-wrap">
        <Button onClick={() => record("practiced")} disabled={task.busy || resource.loading || !task.online}>Log practice</Button>
        <Button variant="secondary" onClick={() => record("rested")} disabled={task.busy || resource.loading || !task.online}>Log a rest day</Button>
      </div> : <p>Today’s check-in is saved. The next check-in opens tomorrow in India time.</p>}
      {!task.online && <p role="status">Reconnect to save a check-in.</p>}
      <Feedback feedback={task.feedback} />
    </div> : <p role="status">You checked in for every day of this course.</p>}
  </section>;
}
