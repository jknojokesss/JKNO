// The words, people and numbers are in lib/workbench/sal-and-ninas.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/sal-and-ninas'

export default function Sample() {
  return <Workbench config={config} />
}
