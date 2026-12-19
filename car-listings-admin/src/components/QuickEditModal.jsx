import { App, Form, Input, InputNumber, Modal } from 'antd'
import { useState } from 'react'
import { updateCar } from '../api/cars.js'
import { describeError } from '../api/client.js'
import { useLocale } from '../hooks/useLocale.js'
import { railsErrorsToFormik } from '../railsErrors.js'

function QuickEditModal({ car, open, onClose, afterClose, onSaved }) {
  const { t } = useLocale()
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  async function handleFinish(values) {
    setSaving(true)
    try {
      const saved = await updateCar(car.id, values)
      message.success(t('car.updated'))
      onSaved(saved)
    } catch (error) {
      if (error.response?.status === 422) {
        const errors = railsErrorsToFormik(error.response.data.errors)
        form.setFields(
          Object.entries(errors).map(([name, text]) => ({ name, errors: [t(text, { field: t(`field.${name}`) })] })),
        )
      } else {
        message.error(t('form.couldNotSave', { reason: describeError(error, t) }))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={car && t('table.quickEditTitle', { title: car.title })}
      open={open}
      onOk={() => form.submit()}
      onCancel={onClose}
      afterClose={afterClose}
      confirmLoading={saving}
      okText={t('form.saveChanges')}
      cancelText={t('form.cancel')}
      destroyOnHidden
    >
      {car && (
        <Form form={form} layout="vertical" initialValues={{ price: car.price, vin: car.vin }} onFinish={handleFinish}>
          <Form.Item
            name="price"
            label={t('field.price')}
            rules={[{ required: true, type: 'integer', min: 1000, message: t('error.price') }]}
          >
            <InputNumber style={{ width: '100%' }} step={500} />
          </Form.Item>
          <Form.Item
            name="vin"
            label={t('field.vin')}
            normalize={(value) => value?.toUpperCase()}
            rules={[
              { required: true, message: t('error.vinRequired') },
              { pattern: /^[A-HJ-NPR-Z0-9]{17}$/, message: t('error.vin') },
            ]}
          >
            <Input spellCheck={false} dir="ltr" />
          </Form.Item>
        </Form>
      )}
    </Modal>
  )
}

export default QuickEditModal
