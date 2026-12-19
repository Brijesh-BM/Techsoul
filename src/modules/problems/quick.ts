/**
 * Quick problems: a short form for "why does this happen?" questions. They only ask for an
 * explanation, so nobody is asked for days of free work on the strength of a short post.
 * Pure module.
 */
export const QUICK_CRITERION = "The answer explains the cause and gives a way to resolve it.";
export const QUICK_OUTCOME = "An explanation of the cause and how to resolve it.";

/** The summary shown on cards, taken from the start of the description. */
export function quickSummary(description: string, max = 280): string {
  const plain = description.replace(/```[\s\S]*?```/g, " ").replace(/\s+/g, " ").trim();
  return plain.length <= max ? plain : `${plain.slice(0, max - 1).trimEnd()}…`;
}
