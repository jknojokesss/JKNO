// The words, people and numbers are in lib/workbench/selby-family-dental.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/selby-family-dental'

export default function Sample() {
  return <Workbench config={config} />
}
