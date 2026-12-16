import { TRY_INDUSTRIES } from '../lib/tryIndustries'

// The booth's industry tiles, on the website. Each tile opens a full sample
// portal for that kind of business at /try/<slug> (public/try.html), which is
// the booth demo minus the kiosk behavior, with a phone layout.
export default function IndustryPicker({ compact = false }) {
  return (
    <div className={`jk-pick${compact ? ' jk-pick--compact' : ''}`}>
      <div className="jk-pick__grid">
        {TRY_INDUSTRIES.map((it) => (
          <a
            key={it.slug}
            href={`/try/${it.slug}`}
            className={`jk-pick__tile${it.slug === 'other' ? ' jk-pick__tile--other' : ''}`}
            style={{ '--a': it.color }}
          >
            <span className="jk-pick__ic" dangerouslySetInnerHTML={{ __html: it.icon }} />
            <span className="jk-pick__txt">
              <span className="jk-pick__name">{it.name}</span>
              <span className="jk-pick__hook">{it.hook}</span>
            </span>
          </a>
        ))}
      </div>
      <style jsx>{`
        .jk-pick {
          background: #10151c;
          border-radius: 14px;
          padding: clamp(12px, 2vw, 22px);
          margin: 1rem 0 1.25rem;
        }
        .jk-pick__grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
          gap: 10px;
        }
        .jk-pick__tile {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 14px;
          background: #181e27;
          border: 1px solid #252d38;
          border-left: 3px solid var(--a);
          border-radius: 10px;
          color: #f2efe8;
          text-decoration: none;
          min-height: 68px;
          transition: background 0.15s, border-color 0.15s;
        }
        .jk-pick__tile:hover,
        .jk-pick__tile:focus-visible {
          background: #1f2732;
          border-color: var(--a);
          outline: none;
        }
        .jk-pick__tile--other {
          grid-column: 1 / -1;
          border-style: dashed;
          border-left-style: solid;
        }
        .jk-pick__ic {
          flex: none;
          width: 30px;
          height: 30px;
          color: var(--a);
          filter: brightness(1.35);
        }
        .jk-pick__ic :global(svg) {
          width: 100%;
          height: 100%;
        }
        .jk-pick__txt {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .jk-pick__name {
          font-weight: 700;
          font-size: 15px;
          line-height: 1.2;
        }
        .jk-pick__hook {
          font-size: 13px;
          color: #9aa4b2;
          line-height: 1.25;
        }
        @media (max-width: 560px) {
          .jk-pick__grid {
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }
          .jk-pick__tile {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
            padding: 12px;
          }
          .jk-pick__name {
            font-size: 14px;
          }
          .jk-pick__hook {
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  )
}
