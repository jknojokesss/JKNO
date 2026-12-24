import { SAMPLE_TILES } from '../lib/sampleList'

// The list of samples on /demos. The list itself lives in lib/sampleList.js;
// add or change a sample there.
//
// This was a grid of thirty-odd identical icon boxes. It is a plain ruled
// list now, the same as "Pick your business" on the homepage: a name, and one
// line on what the sample shows.
export default function IndustryPicker() {
  return (
    <ul className="jk-list">
      {SAMPLE_TILES.map((it) => (
        <li key={it.slug}>
          <a href={it.href}>
            <b>{it.name}</b>
            <span>{it.hook}</span>
          </a>
        </li>
      ))}
      <style jsx>{`
        .jk-list {
          list-style: none;
          margin: 0;
          padding: 0;
          columns: 2;
          column-gap: 72px;
          border-top: 1px solid rgba(170, 200, 255, 0.17);
        }
        li {
          break-inside: avoid;
          border-bottom: 1px solid rgba(170, 200, 255, 0.1);
        }
        a {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 20px;
          padding: 15px 0;
          font-size: 15.5px;
          text-decoration: none !important;
        }
        b {
          font-weight: 560;
          letter-spacing: -0.008em;
        }
        span {
          color: #8492a8 !important;
          font-size: 14.5px;
          text-align: right;
        }
        a:hover span {
          color: #f3f6fb !important;
        }
        @media (max-width: 760px) {
          .jk-list {
            columns: 1;
          }
          a {
            display: block;
          }
          span {
            display: block;
            text-align: left;
            margin-top: 2px;
          }
        }
      `}</style>
    </ul>
  )
}
