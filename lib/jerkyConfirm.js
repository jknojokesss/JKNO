// ── Jerky Munch connector: read it back, then save ────────────────────────
// SERVER-SIDE ONLY.
//
// Anything that moves a store's numbers, records money, touches QuickBooks or
// sends an email goes through two calls: the first returns a preview and a
// confirm_token and saves NOTHING; the second, with the same inputs plus the
// token, saves. The token is an HMAC over (action, exact inputs, a fingerprint
// of the current state), so it is refused if:
//   * the inputs differ from what was previewed (Claude can't preview 24 bags
//     and then save 240),
//   * the state changed in between (edited in the app, or already applied — a
//     retry or a double tap cannot record the same thing twice),
//   * it is older than 15 minutes.
// `state` must therefore include something that changes when the action lands.
import { sign, verify, hmacHex } from './jerkyConnectorAuth'

const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o }, {}) : x))

export const fingerprint = (action, input, state) => hmacHex(canon([action, input, state]))
export const signConfirm = (action, input, state) => sign({ t: 'confirm', f: fingerprint(action, input, state) }, 15 * 60)
export function verifyConfirm(token, action, input, state) {
  const body = verify(token, 'confirm')
  return !!body && body.f === fingerprint(action, input, state)
}
// The id QuickBooks dedupes on (its `requestid`). One id per PREVIEW, taken from
// that preview's own token: sending the same confirmation twice (double tap,
// retry) reuses it and QuickBooks ignores the repeat, but a new preview always
// gets a new id.
// It used to be derived from the inputs and state instead. On 12/15 the same
// test invoice was created, deleted, and created again with identical inputs:
// same id, so QuickBooks answered with its saved reply for the DELETED invoice
// and created nothing — and the tool reported "created #1415". Identical
// requests are normal (same store, same quantity, every week), so the id must
// never depend on what is being asked, only on which confirmation asked it.
export const requestIdFromToken = (token) => `jm-c-${hmacHex('requestid|' + String(token)).slice(0, 32)}`

export const PREVIEW_NEXT = 'Nothing has been saved. Read this back to him in plain words. Only after he clearly says yes, call the same tool again with the SAME fields plus this confirm_token.'
export const STALE = 'That confirmation is no longer valid (expired, changed, or already done). Call again without confirm_token and read the new preview back.'
