// Shared “portal vs QuickBooks” block for sample portals — matches what we sell
// in lib/buildStack.js (financials vs QBO, month-end close).

/**
 * @param {{
 *   title?: string
 *   intro: string
 *   rows: { label: string, portal: string, qbo: string, inSync?: boolean }[]
 *   footnote?: string
 *   statementColumnLabel?: string
 *   bullets?: string[]
 *   headFont?: string
 *   monoFont?: string
 *   ink?: string
 *   muted?: string
 *   green?: string
 *   border?: string
 * }} props
 */
export default function DemoBooksPanel({
  title = 'QuickBooks at month-end',
  intro,
  rows,
  footnote = 'Nightly sync on P&L, balance sheet, and GL — month-end journal entries post when you approve.',
  statementColumnLabel = 'QBO statement',
  bullets,
  headFont = "'Inter', sans-serif",
  monoFont = "'IBM Plex Mono', monospace",
  ink = '#F3F6FB',
  muted = '#A6B5CA',
  green = '#5FD39A',
  border = '#1D3350',
  warn = '#E5B96A',
}) {
  const card = {
    background: '#0E2138',
    border: `1px solid ${border}`,
    borderRadius: '4px',
    padding: '20px 22px',
    maxWidth: '720px',
  }
  const th = {
    fontFamily: monoFont,
    fontSize: 'var(--fs-s,12px)',
    letterSpacing: '0',
    textTransform: 'none',
    color: muted,
    textAlign: 'left',
    padding: '8px 10px',
    borderBottom: `1px solid ${border}`,
  }
  const td = {
    fontSize: 'var(--fs-m,13px)',
    color: ink,
    padding: '10px',
    borderBottom: `1px solid ${border}`,
    verticalAlign: 'middle',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={card}>
        <div style={{ fontFamily: headFont, fontSize: '20px', fontWeight: 600, color: ink, marginBottom: '8px' }}>{title}</div>
        <div style={{ fontSize: 'var(--fs-m,13px)', color: muted, lineHeight: 1.6, marginBottom: '16px' }}>{intro}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Line</th>
              <th style={{ ...th, textAlign: 'right' }}>Portal</th>
              <th style={{ ...th, textAlign: 'right' }}>{statementColumnLabel}</th>
              <th style={{ ...th, textAlign: 'right' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, portal, qbo, inSync = portal === qbo }) => (
              <tr key={label}>
                <td style={td}>{label}</td>
                <td style={{ ...td, textAlign: 'right', fontFamily: monoFont }}>{portal}</td>
                <td style={{ ...td, textAlign: 'right', fontFamily: monoFont }}>{qbo}</td>
                <td
                  style={{
                    ...td,
                    textAlign: 'right',
                    fontFamily: monoFont,
                    fontSize: 'var(--fs-s,12px)',
                    fontWeight: 600,
                    color: inSync ? green : warn,
                  }}
                >
                  {inSync ? 'In sync' : 'Review'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {footnote && (
          <p style={{ fontSize: 'var(--fs-s,12px)', color: muted, marginTop: '14px', lineHeight: 1.5, marginBottom: 0 }}>{footnote}</p>
        )}
      </div>
      {bullets?.length ? (
        <div style={{ ...card, borderLeft: '1px solid #1D3350', maxWidth: '720px' }}>
          <div style={{ fontFamily: monoFont, fontSize: 'var(--fs-s,12px)', letterSpacing: '0', color: muted, marginBottom: '8px' }}>Month-end (when you close)</div>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--fs-m,13px)', color: ink, lineHeight: 1.6 }}>
            {bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
