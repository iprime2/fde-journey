// The sidebar's Jobs count (design spec 11.15.2): the number of open applications (Interested to
// Offer), a single number in `num` `muted`, shown only above 0. The link's name carries it as one
// hidden text, "Jobs, 5 open" (as the Notifications link does: a separate hidden ", 5 open" would be
// read with a space before the comma); the visible number is aria-hidden. Server Component; the
// count is one cached query per request (getMyOpenJobCount), and null (no count) if it can't be read.
import { jobsNavCount } from "@/lib/jobs-view";
import { getMyOpenJobCount } from "@/lib/my-jobs";

export async function JobsNavPart({ part, label }: { part: "label" | "count"; label: string }) {
  const count = jobsNavCount(await getMyOpenJobCount());
  if (part === "label") {
    if (count === null) return label;
    return (
      <>
        <span aria-hidden="true">{label}</span>
        <span className="sr-only">{`${label}, ${count} open`}</span>
      </>
    );
  }
  if (count === null) return null;
  return (
    <span aria-hidden="true" data-jobs-count="" className="type-num whitespace-nowrap text-muted">
      {count}
    </span>
  );
}
