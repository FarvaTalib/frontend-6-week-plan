import { useEffect } from 'react'
import EffectLab from '../components/EffectLab.jsx'
import KeyDemo from '../components/KeyDemo.jsx'
import Panel from '../components/Panel.jsx'
import StateLab from '../components/StateLab.jsx'

function LabsPage() {
  useEffect(() => {
    document.title = 'Labs · Car Listings Admin'
  }, [])

  return (
    <>
      <h1>Labs</h1>
      <Panel title="Effect lab">
        <EffectLab />
      </Panel>
      <Panel title="State lab">
        <StateLab />
      </Panel>
      <Panel title="Why keys matter">
        <KeyDemo />
      </Panel>
    </>
  )
}

export default LabsPage
