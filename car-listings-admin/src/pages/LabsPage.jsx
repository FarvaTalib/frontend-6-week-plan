import ContextLab from '../components/ContextLab.jsx'
import EffectLab from '../components/EffectLab.jsx'
import HooksLab from '../components/HooksLab.jsx'
import KeyDemo from '../components/KeyDemo.jsx'
import Panel from '../components/Panel.jsx'
import StateLab from '../components/StateLab.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'

function LabsPage() {
  const { t } = useLocale()
  useDocumentTitle(t('labs.title'))

  return (
    <>
      <h1>{t('labs.title')}</h1>
      <p lang="en" dir="ltr">
        {t('labs.note')}
      </p>
      <div lang="en" dir="ltr">
        <Panel title="Context lab">
          <ContextLab />
        </Panel>
        <Panel title="Hooks lab">
          <HooksLab />
        </Panel>
        <Panel title="Effect lab">
          <EffectLab />
        </Panel>
        <Panel title="State lab">
          <StateLab />
        </Panel>
        <Panel title="Why keys matter">
          <KeyDemo />
        </Panel>
      </div>
    </>
  )
}

export default LabsPage
