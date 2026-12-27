// A retired roadmap task's learning resources shown under another task (M24, design spec 24.2), the
// way a certification phase's step 1 shows one (M23, `CertStage.resourcesFrom` in stages.ts). App
// only: the tracker artifact doesn't show them.
//
// Keyed by the task that shows them (never retired); the value is the retired task whose resources
// (code ones, then published admin ones) follow the task's own in its list, numbered on. Their ids
// (`r3-9-1`) stay their own, so saved ticks and notes stay with them. Append only.
export const TASK_RESOURCES_FROM: Readonly<Record<string, string>> = {
  "l6-5": "l3-9",
};
