"use client";

import { useActionState, type ReactNode } from "react";
import { initialFormState } from "@/components/forms/form-message";
import { Button, type ButtonVariant } from "@/components/ui/button";
import type { FormState } from "@/modules/auth/schemas";
import { cn } from "@/lib/cn";

/** A compact form for one admin action, with its result shown inline. */
export function ActionForm({
  action,
  children,
  submitLabel,
  variant = "secondary",
  confirm,
  className,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children?: ReactNode;
  submitLabel: string;
  variant?: ButtonVariant;
  /** Ask for confirmation first (irreversible or user-facing actions). */
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const error = state.fieldErrors ? Object.values(state.fieldErrors)[0] : undefined;
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {children}
      <Button type="submit" size="sm" variant={variant} loading={pending}>{submitLabel}</Button>
      {(state.message || error) && (
        <span role="status" className={cn("text-[13px]", state.ok ? "text-success" : "text-danger")}>{error ?? state.message}</span>
      )}
    </form>
  );
}
