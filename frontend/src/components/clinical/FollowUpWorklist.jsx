/* eslint-disable react/prop-types */
import { useState } from "react";
import { useCareResource } from "../../hooks/useCareResource";
import { Banner, Button, Card, LoadingState } from "../ui";

export default function FollowUpWorklist({ owner }) {
  const [open, setOpen] = useState(false);
  const resource = useCareResource(open ? "/api/opd/me/follow-ups" : null, owner);
  return <Card>
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Upcoming OPD follow-ups</summary>
      {open && <div className="mp-stack min-w-0">
        <p>Visits you completed with a follow-up scheduled in the next 15 days, including today.</p>
        <Button variant="secondary" onClick={resource.refresh} disabled={resource.loading}>Refresh follow-ups</Button>
        {resource.loading ? <LoadingState>Loading follow-ups…</LoadingState> : resource.error ? <Banner>{resource.error}</Banner> : resource.data && (
          resource.data.items.length ? <>
            <ul className="mp-stack min-w-0">
              {resource.data.items.map(item => <li key={item.id} className="[overflow-wrap:anywhere]">
                <time dateTime={item.date}>{new Date(item.date).toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" })}</time>
                {" · "}{item.token}{" · "}{item.name || "Patient"}
              </li>)}
            </ul>
            {resource.data.truncated && <p>Showing the first 30 follow-ups by date.</p>}
          </> : <p>No upcoming follow-ups in this window.</p>
        )}
      </div>}
    </details>
  </Card>;
}
