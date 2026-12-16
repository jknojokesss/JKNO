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
          padding: 14px;
          background: #fff;
          border: 1px solid var(--m-line, #e5e0d6);
          border-left: 3px solid var(--jk-gold, #c9a84c);
          border-radius: 6px;
          color: var(--jk-ink, #1a1a1a);
          text-decoration: none;
          min-height: 68px;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
          transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
        }
        .jk-pick__tile:hover,
        .jk-pick__tile:focus-visible {
          border-color: var(--jk-gold, #c9a84c);
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.1);
          transform: translateY(-1px);
          outline: none;
        }
        .jk-pick__tile--other {
          grid-column: 1 / -1;
          border-style: dashed;
          border-left-style: solid;
        }
        .jk-pick__ic {
          flex: none;
          width: 28px;
          height: 28px;
          color: var(--jk-sky-top, #2a4478);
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
          color: #5b6472;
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
