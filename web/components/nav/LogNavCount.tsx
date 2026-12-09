// The learning log's menu count (M10, design spec 13.2): topics due today, overdue included, a
// single number in `num` `muted`, shown only above 0. The link's name carries it as one hidden text,
// "Log, 3 due" (as the Jobs count does); the visible number is aria-hidden. Server Component; the
// count is one cached query per request (getMyDueTopicCount), and null (no count) when the section
// is off or it can't be read.
import { getMyDueTopicCount } from "@/lib/my-log";
import { LogNavText } from "./LogNavText";

export async function LogNavPart({ part, label }: { part: "label" | "count"; label: string }) {
  const due = await getMyDueTopicCount();
  return <LogNavText part={part} label={label} due={due} />;
}
