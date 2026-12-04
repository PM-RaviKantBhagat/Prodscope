"use client";

type S = { skill: string; score: number; evidence?: string };

/** The six thinking skills, scored 1-5. Shows a faint "before" marker when there's an earlier check. */
export default function SkillBars({ now, before }: { now: readonly S[]; before?: readonly S[] }) {
  return (
    <div className="sb">
      {now.map((k) => {
        const b = before?.find((x) => x.skill === k.skill);
        return (
          <div key={k.skill} className="sb-row">
            <div className="sb-top">
              <span>{k.skill}</span>
              <b>
                {b && b.score !== k.score && <small className={k.score > b.score ? "up" : "down"}>{k.score > b.score ? "▲" : "▼"} from {b.score} </small>}
                {k.score}/5
              </b>
            </div>
            <div className="sb-bar">
              {b && <i className="sb-before" style={{ left: `${(b.score / 5) * 100}%` }} />}
              <i className={`sb-fill ${k.score >= 4 ? "good" : k.score === 3 ? "mid" : "low"}`} style={{ width: `${(k.score / 5) * 100}%` }} />
            </div>
            {k.evidence && <small className="sb-ev">{k.evidence}</small>}
          </div>
        );
      })}
    </div>
  );
}
