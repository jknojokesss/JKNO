// The words, people and numbers are in lib/workbench/averill-home-care.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/averill-home-care'

export default function Sample() {
  return <Workbench config={config} />
}
