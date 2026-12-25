// A large task's ordered parts (M31, design spec 28): "› Parts (3, in order)" above its learning
// resources. Server Component: a native disclosure, closed on every load, nothing stored. Text
// only: the labs and resources are named, not linked or ticked, because their own rows are just below.
import type { PartModel } from "@/lib/views";

export function TaskParts({ taskTitle, parts }: { taskTitle: string; parts: readonly PartModel[] }) {
  return (
    // -mt-2 as the resource list has; mb-2 is what that list's own -mt-2 takes back, so the two
    // 44 px targets touch and never overlap.
    <details className="group col-span-full -mt-2 mb-2 pl-3 md:col-start-2 md:pl-0">
      <summary className="type-small flex min-h-11 w-fit items-center gap-2 rounded-sm font-semibold text-accent">
        <span aria-hidden="true" className="inline-block font-mono group-open:rotate-90 motion-safe:transition-transform motion-safe:duration-200">
          ›
        </span>
        <span>
          Parts ({parts.length}, in order)<span className="sr-only"> for {taskTitle}</span>
        </span>
      </summary>
      <ol className="type-small mb-2 rounded-md border border-line bg-sunk text-muted [overflow-wrap:anywhere]">
        {parts.map((part) => (
          <li key={part.title} className="border-t border-line px-3 py-3 first:border-t-0">
            <div className="max-w-[34em] space-y-2">
              <p className="type-body-strong text-ink">{part.title}</p>
              {part.why && (
                <p>
                  <Label>Why:</Label> {part.why}
                </p>
              )}
              {part.learn && part.learn.length > 0 && (
                <div>
                  <p>
                    <Label>What to learn</Label>
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {part.learn.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}
              <Named label="Labs:" items={part.labs} />
              <Named label="Resources:" items={part.resources} />
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <b className="font-semibold text-ink">{children}</b>;
}

/** "Labs:" then "lb3-5-3 · title", one a line; nothing when there are none. */
function Named({ label, items }: { label: string; items: PartModel["labs"] }) {
  if (items.length === 0) return null;
  return (
    <p>
      <Label>{label}</Label>
      {items.map((item) => (
        <span key={item.id} className="block">
          {item.id} · {item.title}
        </span>
      ))}
    </p>
  );
}
