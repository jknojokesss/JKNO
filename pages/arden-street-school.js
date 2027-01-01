// The words, people and numbers are in lib/workbench/arden-street-school.js; the screens are components/Workbench.js.
import Workbench from '../components/Workbench'
import config from '../lib/workbench/arden-street-school'

export default function Sample() {
  return <Workbench config={config} />
}
