// Rows of a sample snapshot (data/*-sample.json, made by scripts/snapshot-sample-data.mjs) as objects.
export const sampleRows = (snapshot, table) => {
  const { cols, rows } = snapshot[table]
  return rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]])))
}
