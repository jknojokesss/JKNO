/*
 * How a store's name reads on screen and on its statement: "corner market" -> "Corner Market".
 *
 * Display only. The saved name stays exactly as typed, because renames, duplicate checks and
 * QuickBooks customer matching all work from it. Never save or send what this returns.
 *
 * Only words typed entirely in lowercase change, so names with their own capitals or initials
 * ("Zip K", "McBride", "A&B") are left alone, and small joining words stay small ("Bread and Salt").
 */
const SMALL = new Set(['and', 'of', 'the', 'at', 'on', 'in', 'by', 'for', 'to', 'a', 'an', 'or'])

export function storeDisplayName(name) {
  let first = true
  return String(name || '').replace(/[^\s\-/()&]+/g, (word) => {
    const isFirst = first
    first = false
    if (word !== word.toLowerCase() || (!isFirst && SMALL.has(word))) return word
    return word.charAt(0).toUpperCase() + word.slice(1)
  })
}
