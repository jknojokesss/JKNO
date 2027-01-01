// The words, people and numbers are in lib/workbench/suite-5-therapy.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/suite-5-therapy'

export default function Sample() {
  return <Workbench config={config} />
}
