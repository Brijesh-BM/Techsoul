/**
 * Acceptance criteria keep their id across edits, so a score can always be traced to the
 * criterion it judged, even after rewording or reordering.
 */
export type CriterionInput = { id: string; text: string; required: boolean };

/** Pairs the parallel form fields (criteria, criterionId, criterionRequired) and drops empty rows. */
export function zipCriteria(texts: string[], ids: string[], required: string[]): CriterionInput[] {
  return texts
    .map((text, i) => ({ id: ids[i] ?? "", text: text.trim(), required: required[i] !== "0" }))
    .filter((c) => c.text);
}

/** How to get from the stored criteria to the submitted list without replacing kept rows. */
export function planCriteria(existingIds: string[], next: CriterionInput[]) {
  const existing = new Set(existingIds);
  const used = new Set<string>();
  const update: (CriterionInput & { order: number })[] = [];
  const create: { text: string; required: boolean; order: number }[] = [];
  next.forEach(({ id, text, required }, order) => {
    if (existing.has(id) && !used.has(id)) {
      used.add(id);
      update.push({ id, text, required, order });
    } else {
      create.push({ text, required, order });
    }
  });
  return { update, create, remove: existingIds.filter((id) => !used.has(id)) };
}
