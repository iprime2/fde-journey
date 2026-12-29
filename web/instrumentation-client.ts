// Next runs this file once per full load, before the app hydrates. Browsers call window's popstate
// listeners in the order they were added, and Next's own renders the page before a later one would
// run, so the listener that ScrollToHash relies on is added here.
import { recordTraversals } from "@/components/nav/traversal";

recordTraversals();
