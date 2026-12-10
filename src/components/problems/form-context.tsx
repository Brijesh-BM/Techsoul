"use client";

import { createContext, useContext } from "react";

/** Field errors of the enclosing problem form, keyed by input name (e.g. "title", "t.board"). */
export const ProblemFormErrors = createContext<Record<string, string>>({});

export function useFieldError(name: string): string | undefined {
  return useContext(ProblemFormErrors)[name];
}

export function useFieldErrors(): Record<string, string> {
  return useContext(ProblemFormErrors);
}
