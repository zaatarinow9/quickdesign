import type { KeyboardEvent } from "react";

/**
 * Enter in einem einzeiligen Feld eines Dialogs = Hauptknopf (Speichern/Anlegen).
 * Mehrzeilige Felder, Knöpfe und Felder mit data-no-enter bleiben unberührt.
 */
export function enterSubmit(submit: () => void, enabled = true) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if (!enabled || e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    const t = e.target as HTMLElement;
    if (t.tagName !== "INPUT" || t.closest("[data-no-enter]")) return;
    const type = (t as HTMLInputElement).type;
    if (["file", "checkbox", "radio", "range", "button", "submit"].includes(type)) return;
    e.preventDefault();
    submit();
  };
}
