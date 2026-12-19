import { Alert, Button, Checkbox, Input, Table } from 'antd'
import { Profiler, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { describeError } from '../api/client.js'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import FavouriteButton from '../components/FavouriteButton.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'
import { recordRender } from '../utils/profiler.js'

function AllCarsPage() {
  const { t, dir, formatPrice, formatKm } = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const virtual = searchParams.get('virtual') === '1'
  const boom = searchParams.has('boom')
  const [find, setFind] = useState('')
  const { data, status, error, retry } = useFetch('/cars')
  useDocumentTitle(t('all.title'))

  const numberAlign = dir === 'rtl' ? 'left' : 'right'
  const needle = find.trim().toLowerCase()
  const rows = useMemo(() => (data ?? []).filter((car) => car.title.toLowerCase().includes(needle)), [data, needle])

  const columns = useMemo(() => [
    {
      title: t('field.title'),
      dataIndex: 'title',
      key: 'title',
      render: (title, car) => {
        if (boom && car.id === 3) throw new Error(`Could not render car ${car.id}`)
        return <Link to={`/cars/${car.id}`}>{title}</Link>
      },
    },
    { title: t('field.make'), dataIndex: 'make', key: 'make', width: 110 },
    { title: t('field.location'), dataIndex: 'location', key: 'location', width: 150 },
    { title: t('field.km'), dataIndex: 'km', key: 'km', align: numberAlign, width: 130, render: (km) => formatKm(km) },
    { title: t('field.price'), dataIndex: 'price', key: 'price', align: numberAlign, width: 140, render: (price) => formatPrice(price) },
    {
      title: t('all.saved'),
      key: 'saved',
      width: 90,
      render: (_, car) => <FavouriteButton car={car} />,
    },
  ], [t, formatKm, formatPrice, numberAlign, boom])

  function setVirtual(on) {
    const next = new URLSearchParams(searchParams)
    if (on) next.set('virtual', '1')
    else next.delete('virtual')
    setSearchParams(next, { replace: true })
  }

  return (
    <>
      <h1>{t('all.title')}</h1>
      <div className="table-filters">
        <label htmlFor="all-find">{t('all.find')}</label>
        <Input id="all-find" value={find} onChange={(event) => setFind(event.target.value)} allowClear style={{ maxWidth: 260 }} />
        <Checkbox checked={virtual} onChange={(event) => setVirtual(event.target.checked)}>
          {t('all.virtual')}
        </Checkbox>
        <p className="result-count">{t('all.count', { count: rows.length })}</p>
      </div>
      {status === 'error' && (
        <Alert type="error" showIcon message={describeError(error, t)} action={<Button onClick={retry}>{t('common.tryAgain')}</Button>} />
      )}
      <ErrorBoundary
        resetKey={searchParams.toString()}
        fallback={({ error: renderError, reset }) => (
          <Alert type="error" showIcon role="alert" message={t('all.crashed')} description={renderError.message} action={<Button onClick={reset}>{t('common.tryAgain')}</Button>} />
        )}
      >
        <Profiler id="all-cars-table" onRender={recordRender}>
          <Table
            rowKey="id"
            columns={columns}
            dataSource={rows}
            loading={status === 'loading'}
            pagination={false}
            virtual={virtual}
            scroll={{ x: 900, y: 560 }}
            size="small"
          />
        </Profiler>
      </ErrorBoundary>
    </>
  )
}

export default AllCarsPage
