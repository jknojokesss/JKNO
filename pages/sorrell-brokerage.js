// The words, people and numbers are in lib/workbench/sorrell-brokerage.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/sorrell-brokerage'

export default function Sample() {
  return <Workbench config={config} />
}
