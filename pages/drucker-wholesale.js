// The words, people and numbers are in lib/workbench/drucker-wholesale.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/drucker-wholesale'

export default function Sample() {
  return <Workbench config={config} />
}
