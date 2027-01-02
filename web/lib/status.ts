// Status chips and "where am I now" rules, the same as the tracker's. Pure functions.

/**
 * Filled variants are statuses; `tag` (outlined) is an attribute that isn't a status, such as
 * "Badge" on Courses & badges (design spec 4, StatusChip, v0.7).
 */
export type ChipVariant = "neutral" | "ok" | "now" | "warn" | "danger" | "tag";

export interface ChipState {
  label: string;
  variant: ChipVariant;
}

/** Listed but never counted: a badge phase's optional badges (M23), an optional phase (M29) and an optional project (M39). */
export const OPTIONAL_CHIP: ChipState = { label: "Optional", variant: "tag" };

interface DateRange {
  start: string;
  end: string;
}

/** Complete / This phase / Behind / Upcoming. */
export function phaseChip(phase: DateRange, todayIso: string, done: number, total: number): ChipState {
  if (done === total) return { label: "Complete", variant: "ok" };
  if (todayIso >= phase.start && todayIso <= phase.end) return { label: "This phase", variant: "now" };
  if (todayIso > phase.end) return { label: "Behind", variant: "warn" };
  return { label: "Upcoming", variant: "neutral" };
}

/** Complete / Current / In progress / Not started. */
export function moduleChip(done: number, total: number, isCurrent: boolean): ChipState {
  if (done === total) return { label: "Complete", variant: "ok" };
  if (isCurrent) return { label: "Current", variant: "now" };
  return { label: done > 0 ? "In progress" : "Not started", variant: "neutral" };
}

/**
 * "Passed" once the last step is ticked; else "In progress" (M9, design spec 12.6) when `started`:
 * at least one step is In progress or done (derived, nothing stored); else the certification's
 * priority. "In progress" replaces the priority because both won't fit the card head at 320 px.
 */
export function certChip(priority: string, passed: boolean, started = false): ChipState {
  if (passed) return { label: "Passed", variant: "ok" };
  return started ? { label: "In progress", variant: "neutral" } : { label: priority, variant: "neutral" };
}

/** Complete / In progress / Not started. An optional project (M39) says Optional until it is complete. */
export function projectChip(done: number, total: number, optional = false): ChipState {
  if (done === total) return { label: "Complete", variant: "ok" };
  if (optional) return OPTIONAL_CHIP;
  return { label: done > 0 ? "In progress" : "Not started", variant: "neutral" };
}

/**
 * The entries that count (M29, design spec 26): every one but an optional phase. The one filter
 * behind the current phase, the journey's dates (lib/timeline.ts journeySpan) and Home's "Optional next".
 */
export const required = <P extends { isOptional?: boolean }>(entries: readonly P[]): P[] => entries.filter((e) => !e.isOptional);

/**
 * The phase whose dates include today. Before the journey starts: the first phase. After a gap
 * or the end: the first phase not yet complete, else the last one. Never an optional one (M29).
 */
export function pickCurrentPhase<P extends DateRange & { isOptional?: boolean }>(entries: readonly P[], todayIso: string, isComplete: (p: P) => boolean): P {
  const phases = required(entries);
  return (
    phases.find((p) => todayIso >= p.start && todayIso <= p.end) ??
    (todayIso < phases[0].start ? phases[0] : (phases.find((p) => !isComplete(p)) ?? phases[phases.length - 1]))
  );
}

/** The first module with a class not yet done, else the last module. */
export function pickCurrentModule<M>(modules: readonly M[], isComplete: (m: M) => boolean): M {
  return modules.find((m) => !isComplete(m)) ?? modules[modules.length - 1];
}
