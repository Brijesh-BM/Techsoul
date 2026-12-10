import { Alert } from "@/components/ui/states";
import type { FormState } from "@/modules/auth/schemas";

/** Form-level result message from a Server Action (success or error). */
export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <Alert tone={state.ok ? "success" : "error"} aria-live="polite">
      {state.message}
    </Alert>
  );
}

export const initialFormState: FormState = {};
