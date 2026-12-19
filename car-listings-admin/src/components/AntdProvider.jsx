import { App, ConfigProvider } from 'antd'
import arEG from 'antd/es/locale/ar_EG'
import enUS from 'antd/es/locale/en_US'
import { antdTheme } from '../antdTheme.js'
import { useLocale } from '../hooks/useLocale.js'

function AntdProvider({ children }) {
  const { locale, dir } = useLocale()

  return (
    <ConfigProvider theme={antdTheme} direction={dir} locale={locale === 'ar' ? arEG : enUS}>
      <App>{children}</App>
    </ConfigProvider>
  )
}

export default AntdProvider
