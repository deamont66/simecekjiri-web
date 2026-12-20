// Custom analytics events, decoupled from the analytics library: any script can
// call track() without importing PostHog. Events wait in a short queue until
// src/scripts/analytics.ts connects a sender (after the page has loaded, and
// only when analytics is configured); without one they are simply dropped.

export type TrackProps = Record<string, string | number | boolean>;
type Sender = (name: string, props: TrackProps) => void;

const MAX_QUEUED = 20;
let sender: Sender | null = null;
const queue: [string, TrackProps][] = [];

export function track(name: string, props: TrackProps = {}) {
  if (sender) sender(name, props);
  else if (queue.length < MAX_QUEUED) queue.push([name, props]);
}

/** Connects the analytics library; sends what was tracked before it loaded. */
export function setTracker(send: Sender) {
  sender = send;
  for (const [name, props] of queue.splice(0)) send(name, props);
}
