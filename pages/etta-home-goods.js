// The words, people and numbers are in lib/workbench/etta-home-goods.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/etta-home-goods'

export default function Sample() {
  return <Workbench config={config} />
}
