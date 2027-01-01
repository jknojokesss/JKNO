// The words, people and numbers are in lib/workbench/burdick-landscaping.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/burdick-landscaping'

export default function Sample() {
  return <Workbench config={config} />
}
