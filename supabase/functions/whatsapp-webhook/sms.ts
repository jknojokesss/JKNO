// Plain-text-message (SMS) rules, shared by the webhook and tested on their own.
// wa-send carries its own copy of gsm() because edge functions deploy separately.

// Twilio itself blocks a number that sends one of these, before we see it. "Cancel"
// is on the list, so an SMS user must never be told to reply "cancel".
const STOP_WORDS = new Set(["stop", "stopall", "unsubscribe", "cancel", "end", "quit", "revoke", "optout"]);
const START_WORDS = new Set(["start", "unstop"]);
const HELP_WORDS = new Set(["help", "info"]);

export function smsKeyword(body: string): "stop" | "start" | "help" | null {
  const w = body.trim().toLowerCase();
  return STOP_WORDS.has(w) ? "stop" : START_WORDS.has(w) ? "start" : HELP_WORDS.has(w) ? "help" : null;
}

// "stop the morning summary" / "start the daily texts", on either channel.
const WHAT = "(?:(?:the|my|these|this)\\s+)?(?:(?:morning|daily|automatic|auto)\\s+)+(?:summary|summaries|texts?|messages?|briefs?)";
const OFF = new RegExp(`^\\s*(?:please\\s+)?(?:stop|pause|turn off|no more|cancel|end)\\s+(?:sending\\s+(?:me\\s+)?)?${WHAT}(?:\\s+please)?[\\s.!]*$`, "i");
const ON = new RegExp(`^\\s*(?:please\\s+)?(?:start|resume|restart|turn on)\\s+(?:sending\\s+(?:me\\s+)?)?${WHAT}(?:\\s+please)?[\\s.!]*$`, "i");
export function summarySwitch(body: string): "off" | "on" | null {
  return OFF.test(body) ? "off" : ON.test(body) ? "on" : null;
}

// One emoji or curly quote more than doubles what a text costs, so SMS gets
// plain characters only, and no *bold* marks.
export function gsm(t: string): string {
  return t
    .replace(/(^|[\s(])\*(\S[^*\n]*?)\*(?=[\s.,!?:;)]|$)/gm, "$1$2")
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/gm, "$1$2")
    .replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-").replace(/\u2026/g, "...").replace(/[\u2022\u00b7]/g, "-")
    .replace(/\u2192/g, "to").replace(/\u00d7/g, "x").replace(/[\u00a0\u2009\u202f]/g, " ")
    .normalize("NFKD").replace(/[^\n\r\x20-\x5f\x61-\x7e]/g, "")
    .replace(/[ \t]+\n/g, "\n").replace(/^[ \t]+/gm, "").replace(/ {2,}/g, " ").trim();
}
