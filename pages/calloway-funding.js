// The words, people and numbers are in lib/workbench/calloway-funding.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/calloway-funding'

export default function Sample() {
  return <Workbench config={config} />
}
