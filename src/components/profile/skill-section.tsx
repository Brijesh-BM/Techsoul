import { SectionTitle } from "@/components/ui/page-header";
import type { Skill } from "@/modules/skills/rules";
import { LEVELS } from "@/modules/verification/rules";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Skills backed by work on Techsoul, as opposed to the self-declared list above. */
export function SkillSection({ skills, isOwner }: { skills: Skill[]; isOwner: boolean }) {
  if (skills.length === 0 && !isOwner) return null;
  return (
    <section aria-label="Demonstrated skills" className="flex flex-col gap-3">
      <SectionTitle>Demonstrated skills</SectionTitle>
      {skills.length === 0 ? (
        <p className="text-sm text-muted">Nothing yet. Accepted solutions and contributions marked useful appear here.</p>
      ) : (
        <>
          <p className="text-[13px] text-muted">
            From accepted solutions and useful contributions on public problems. The level is the highest one any accepted solution reached.
          </p>
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {skills.map((s) => (
              <li key={s.name} className="flex flex-col gap-0.5 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4">
                <span className="flex-1 text-sm font-medium">{s.name}</span>
                <span className="text-[13px] text-muted">
                  {[s.accepted > 0 && plural(s.accepted, "accepted solution"), s.contributions > 0 && plural(s.contributions, "useful contribution")]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className="text-[13px] sm:w-40 sm:text-right">{s.level === null ? "" : LEVELS[s.level].name}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
