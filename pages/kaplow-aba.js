// The words, people and numbers are in lib/workbench/kaplow-aba.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/kaplow-aba'

export default function Sample() {
  return <Workbench config={config} />
}
