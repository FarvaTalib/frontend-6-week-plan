import { createConsumer } from '@rails/actioncable'
import { currentAccessToken, onSessionEnded, refreshSession, usingMockApi } from './client.js'
import { MOCK_CHANNEL } from './mockAdapter.js'

let consumer = null

onSessionEnded(() => {
  consumer?.disconnect()
  consumer = null
})

function cableUrl() {
  const url = new URL('/cable', import.meta.env.VITE_API_URL)
  url.protocol = url.protocol.replace('http', 'ws')
  url.searchParams.set('token', currentAccessToken() ?? '')
  return url.toString()
}

function subscribeToMock({ onChange, onStatus }) {
  const channel = new BroadcastChannel(MOCK_CHANNEL)
  channel.onmessage = (event) => onChange(event.data)
  onStatus(true)
  return () => channel.close()
}

export function subscribeToCarChanges({ onChange, onStatus }) {
  if (usingMockApi) return subscribeToMock({ onChange, onStatus })

  consumer ??= createConsumer(cableUrl)
  const subscription = consumer.subscriptions.create('CarsChannel', {
    connected: ({ reconnected }) => {
      onStatus(true)
      if (reconnected) onChange({ action: 'reconnected' })
    },
    disconnected: ({ willAttemptReconnect }) => {
      onStatus(false)
      if (!willAttemptReconnect) refreshSession().then(() => consumer?.connect(), () => {})
    },
    rejected: () => onStatus(false),
    received: onChange,
  })

  return () => subscription.unsubscribe()
}
