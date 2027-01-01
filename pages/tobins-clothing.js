// The words, people and numbers are in lib/workbench/tobins-clothing.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/tobins-clothing'

export default function Sample() {
  return <Workbench config={config} />
}
