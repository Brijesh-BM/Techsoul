/**
 * What a person has shown they can do, counted from work on the platform. Counts and the highest
 * verification level only: no scores or percentages. Pure module.
 */
import type { Level } from "@/modules/verification/rules";

export type SkillEvidence = { areas: string[] } & ({ type: "accepted"; level: Level } | { type: "contribution" });

export type Skill = { name: string; accepted: number; contributions: number; level: Level | null };

export function buildSkills(evidence: SkillEvidence[]): Skill[] {
  const skills = new Map<string, Skill>();
  for (const item of evidence) {
    for (const name of new Set(item.areas)) {
      const skill = skills.get(name) ?? { name, accepted: 0, contributions: 0, level: null };
      if (item.type === "accepted") {
        skill.accepted++;
        skill.level = skill.level === null || item.level > skill.level ? item.level : skill.level;
      } else {
        skill.contributions++;
      }
      skills.set(name, skill);
    }
  }
  return [...skills.values()].sort((a, b) => b.accepted - a.accepted || b.contributions - a.contributions || a.name.localeCompare(b.name));
}
