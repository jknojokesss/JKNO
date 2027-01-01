// The words, people and numbers are in lib/workbench/seventh-street-fund.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/seventh-street-fund'

export default function Sample() {
  return <Workbench config={config} />
}
