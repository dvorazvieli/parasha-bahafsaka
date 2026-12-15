// The message under a field, from the rules in lib/validation.ts.
// invalid(id, msg) goes on the input: it marks it and links it to the message, so a screen reader reads both.

export function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? <small className="s-ferr" id={`${id}-err`}>{msg}</small> : null
}

export function invalid(id: string, msg?: string) {
  return msg ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-err` } : {}
}

/** Move focus to the first field with a message (inputs are named by their key). */
export function focusFirst(form: HTMLFormElement, errs: Record<string, string | undefined>) {
  const key = Object.keys(errs).find((k) => errs[k])
  if (key) requestAnimationFrame(() => (form.elements.namedItem(key) as HTMLElement | null)?.focus())
}
