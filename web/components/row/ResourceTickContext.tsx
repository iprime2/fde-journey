"use client";

import { createContext } from "react";

/**
 * Provided by a task's resource list (ResourceList). A resource row inside it reports its tick
 * here, inside the same transition as its own optimistic tick, so the list's count and progress bar
 * (and the task's core hint and soft lock, which read the same live list in the task's RowShell)
 * change at once and go back with the box if the save fails. The task's own row sits outside the
 * list, so its tick never reaches this.
 *
 * A task's Labs group (LabList, M19) provides its own, so a lab's tick moves "Labs 1/2" the same
 * way. The two never meet: the Labs group sits outside the resource list.
 */
export const ResourceTickContext = createContext<((id: string, done: boolean) => void) | null>(null);
