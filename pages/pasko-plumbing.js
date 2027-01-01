// The words, people and numbers are in lib/workbench/pasko-plumbing.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/pasko-plumbing'

export default function Sample() {
  return <Workbench config={config} />
}
