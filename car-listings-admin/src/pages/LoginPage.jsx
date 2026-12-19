import { Alert, Button, Form, Input } from 'antd'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { describeError, usingMockApi } from '../api/client.js'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'

function LoginPage() {
  const { status, signIn } = useCurrentUser()
  const { t } = useLocale()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  useDocumentTitle(t('login.title'))

  const from = location.state?.from
  const destination = from ? `${from.pathname}${from.search}` : '/cars'

  if (status === 'signedIn') return <Navigate to={destination} replace />

  async function handleFinish({ email, password }) {
    setSubmitting(true)
    setError(null)
    try {
      await signIn(email, password)
      navigate(destination, { replace: true })
    } catch (caught) {
      setError(caught.response?.status === 401 ? t('login.invalid') : describeError(caught, t))
      setSubmitting(false)
    }
  }

  return (
    <main className="login">
      <h1>{t('login.title')}</h1>
      {usingMockApi && <p className="notice">{t('login.demoHint')}</p>}
      {error && <Alert type="error" showIcon message={error} role="alert" />}
      <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
        <Form.Item name="email" label={t('login.email')} rules={[{ required: true, message: t('login.emailRequired') }]}>
          <Input type="email" autoComplete="username" />
        </Form.Item>
        <Form.Item name="password" label={t('login.password')} rules={[{ required: true, message: t('login.passwordRequired') }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={submitting} block>
          {t('login.submit')}
        </Button>
      </Form>
    </main>
  )
}

export default LoginPage
