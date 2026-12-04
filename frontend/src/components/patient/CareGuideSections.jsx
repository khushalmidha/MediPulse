/* eslint-disable react/prop-types */
import { careGuideSections, exerciseIllustrations } from "../../utils/careGuide";

export function ExerciseIllustration({ id }) {
  const illustration = exerciseIllustrations.find(item => item.id === id);
  if (!illustration) return null;
  return <figure className="m-0 w-full max-w-sm min-w-0">
    <img className="block w-full h-auto rounded" width={1024} height={768} loading="lazy"
      src={`/care-guide/${illustration.id}.png`} alt={illustration.alt} />
    <figcaption className="mp-field-hint [overflow-wrap:anywhere]">
      <a href={illustration.source} target="_blank" rel="noreferrer">{illustration.label} by BruceBlaus</a>
      {" · "}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
    </figcaption>
  </figure>;
}

export default function CareGuideSections({ guide }) {
  return careGuideSections.filter(([key]) => guide?.[key]).map(([key, label]) => (
    <section className="mp-stack min-w-0" key={key}>
      <h4>{label}</h4>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{guide[key]}</p>
      {key === "movement" && <ExerciseIllustration id={guide.illustration} />}
    </section>
  ));
}
