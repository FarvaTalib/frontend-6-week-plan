import { Alert, Button, Input, Select, Table } from 'antd'
import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { subscribeToCarChanges } from '../api/live.js'
import { BODIES } from '../carSchema.js'
import QuickEditModal from '../components/QuickEditModal.jsx'
import { useCarList } from '../hooks/useCarList.js'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'
import { PER_PAGE, carSaved, fetchCars } from '../store/carsSlice.js'

const PAGE_SIZES = [5, 10, 20, 50]

function toSortOrder(sort, key) {
  const [field, direction] = sort.split('-')
  if (field !== key) return null
  return { asc: 'ascend', desc: 'descend' }[direction] ?? null
}

function CarsTablePage() {
  const { t, dir, formatPrice, formatKm, formatDate } = useLocale()
  const numberAlign = dir === 'rtl' ? 'left' : 'right'
  const { isAdmin } = useCurrentUser()
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const make = searchParams.get('make') ?? ''
  const body = searchParams.get('body') ?? ''
  const sort = searchParams.get('sort') ?? ''
  const page = Math.max(Number(searchParams.get('page')) || 1, 1)
  const requestedPerPage = Number(searchParams.get('per_page'))
  const perPage = PAGE_SIZES.includes(requestedPerPage) ? requestedPerPage : PER_PAGE

  const { cars, status, error, total, makes, retry } = useCarList({ query, make, body, sort, page, perPage })
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [live, setLive] = useState(false)
  useDocumentTitle(t('table.title'))

  useEffect(
    () =>
      subscribeToCarChanges({
        onChange: () => dispatch(fetchCars()),
        onStatus: setLive,
      }),
    [dispatch],
  )

  function updateParams(changes, options) {
    setSearchParams((params) => {
      for (const [name, value] of Object.entries(changes)) {
        const isDefault = !value || (name === 'page' && value === 1) || (name === 'per_page' && value === PER_PAGE)
        if (isDefault) params.delete(name)
        else params.set(name, value)
      }
      return params
    }, options)
  }

  function handleTableChange(pagination, _filters, sorter, extra) {
    if (extra.action === 'sort') {
      const direction = sorter.order === 'ascend' ? 'asc' : 'desc'
      updateParams({ sort: sorter.order ? `${sorter.columnKey}-${direction}` : '', page: 1 })
    } else if (extra.action === 'paginate') {
      const sizeChanged = pagination.pageSize !== perPage
      updateParams({ page: sizeChanged ? 1 : pagination.current, per_page: pagination.pageSize })
    }
  }

  const columns = [
    {
      title: t('field.title'),
      dataIndex: 'title',
      key: 'title',
      render: (title, car) => <Link to={`/cars/${car.id}`}>{title}</Link>,
    },
    { title: t('car.make'), dataIndex: 'make', key: 'make' },
    { title: t('car.body'), dataIndex: 'body', key: 'body' },
    { title: t('car.location'), dataIndex: 'location', key: 'location' },
    {
      title: t('car.mileage'),
      dataIndex: 'km',
      key: 'km',
      align: numberAlign,
      sorter: true,
      sortOrder: toSortOrder(sort, 'km'),
      render: (km) => formatKm(km),
    },
    {
      title: t('car.price'),
      dataIndex: 'price',
      key: 'price',
      align: numberAlign,
      sorter: true,
      sortOrder: toSortOrder(sort, 'price'),
      render: (price) => formatPrice(price),
    },
    {
      title: t('car.listed'),
      dataIndex: 'created_at',
      key: 'created_at',
      sorter: true,
      sortDirections: ['descend', 'ascend'],
      sortOrder: toSortOrder(sort, 'created_at'),
      render: (createdAt) => formatDate(createdAt),
    },
    isAdmin && {
      title: t('table.actions'),
      key: 'actions',
      render: (_, car) => (
        <Button
          size="small"
          onClick={() => {
            setEditing(car)
            setModalOpen(true)
          }}
        >
          {t('table.quickEdit')}
        </Button>
      ),
    },
  ].filter(Boolean)

  return (
    <>
      <h1>
        {t('table.title')}
        {live && <span className="live-badge">{t('table.live')}</span>}
      </h1>

      <div className="table-filters">
        <div className="field">
          <label htmlFor="table-search">{t('cars.search')}</label>
          <Input
            id="table-search"
            type="search"
            allowClear
            value={query}
            onChange={(event) => updateParams({ q: event.target.value, page: 1 }, { replace: query !== '' })}
          />
        </div>
        <div className="field">
          <label htmlFor="table-make">{t('cars.make')}</label>
          <Select
            id="table-make"
            style={{ minWidth: 180 }}
            showSearch
            allowClear
            optionFilterProp="label"
            placeholder={t('cars.allMakes')}
            value={make || undefined}
            options={makes.map((name) => ({ label: name, value: name }))}
            onChange={(value) => updateParams({ make: value ?? '', page: 1 })}
          />
        </div>
        <div className="field">
          <label htmlFor="table-body">{t('cars.body')}</label>
          <Select
            id="table-body"
            style={{ minWidth: 160 }}
            allowClear
            placeholder={t('cars.allBodies')}
            value={body || undefined}
            options={BODIES.map((name) => ({ label: name, value: name }))}
            onChange={(value) => updateParams({ body: value ?? '', page: 1 })}
          />
        </div>
      </div>

      {status === 'error' && (
        <Alert
          type="error"
          showIcon
          message={describeError(error, t)}
          action={
            <Button size="small" onClick={retry}>
              {t('common.tryAgain')}
            </Button>
          }
        />
      )}

      <Table
        rowKey="id"
        columns={columns}
        dataSource={cars.slice(0, perPage)}
        loading={status === 'loading'}
        onChange={handleTableChange}
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize: perPage,
          total,
          showSizeChanger: true,
          pageSizeOptions: PAGE_SIZES,
          showTotal: (count, [from, to]) => t('table.range', { from, to, total: count }),
        }}
      />

      <QuickEditModal
        car={editing}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        afterClose={() => setEditing(null)}
        onSaved={() => {
          setModalOpen(false)
          dispatch(carSaved())
          retry()
        }}
      />
    </>
  )
}

export default CarsTablePage
