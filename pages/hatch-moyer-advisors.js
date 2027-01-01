// The words, people and numbers are in lib/workbench/hatch-moyer-advisors.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/hatch-moyer-advisors'

export default function Sample() {
  return <Workbench config={config} />
}
