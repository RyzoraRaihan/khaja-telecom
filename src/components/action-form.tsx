"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

export type ActionState = { ok: boolean; message: string; redirect?: string } | null;

export function SubmitButton({
  children,
  className = "btn btn-dark w-full",
  pendingText,
}: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingText ?? "Please wait…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state || !state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-xl px-3.5 py-2.5 text-sm ${
        state.ok ? "bg-mist text-ink border border-line" : "bg-red-50 text-red-700 border border-red-200"
      }`}
    >
      {state.message}
    </p>
  );
}

/**
 * Client wrapper for a form that calls a server action returning { ok, message }.
 * Server-rendered fields are passed as children.
 */
export function ActionForm({
  action,
  children,
  className = "space-y-4",
  buttonLabel,
  buttonClassName = "btn btn-dark w-full",
  pendingText,
  hideButton,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  buttonLabel?: string;
  buttonClassName?: string;
  pendingText?: string;
  hideButton?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className} noValidate>
      {children}
      <FormMessage state={state} />
      {hideButton ? null : (
        <SubmitButton className={buttonClassName} pendingText={pendingText}>
          {buttonLabel ?? "Submit"}
        </SubmitButton>
      )}
    </form>
  );
}
