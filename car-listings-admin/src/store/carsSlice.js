import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import { api } from '../api/client.js'

export const PER_PAGE = 5

const initialState = {
  filters: { q: '', make: '', body: '', sort: '' },
  page: 1,
  perPage: PER_PAGE,
  items: [],
  total: 0,
  status: 'idle',
  error: null,
  requestId: null,
  makes: [],
  makesStatus: 'idle',
}

export function toListSearch(filters, page, perPage = PER_PAGE) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
  if (page > 1) params.set('page', page)
  if (perPage !== PER_PAGE) params.set('per_page', perPage)
  return params.size ? `?${params}` : ''
}

function toSerializableError(error) {
  return { code: error.code, response: error.response && { status: error.response.status } }
}

export const fetchCars = createAsyncThunk('cars/fetch', async (_, { getState, signal, rejectWithValue }) => {
  const { filters, page, perPage } = getState().cars
  const params = { ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), page, per_page: perPage }
  try {
    const response = await api.get('/cars', { params, signal })
    return { items: response.data, total: Number(response.headers['total-count']) }
  } catch (error) {
    return rejectWithValue(toSerializableError(error))
  }
})

export const fetchMakes = createAsyncThunk(
  'cars/fetchMakes',
  async () => {
    const { data } = await api.get('/cars/makes')
    return data
  },
  { condition: (_, { getState }) => getState().cars.makesStatus === 'idle' },
)

const carsSlice = createSlice({
  name: 'cars',
  initialState,
  reducers: {
    listParamsChanged(state, action) {
      state.filters = action.payload.filters
      state.page = action.payload.page
      state.perPage = action.payload.perPage ?? PER_PAGE
    },
    carSaved(state) {
      state.makesStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCars.pending, (state, action) => {
        state.status = 'loading'
        state.error = null
        state.requestId = action.meta.requestId
      })
      .addCase(fetchCars.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.requestId) return
        state.status = 'success'
        state.items = action.payload.items
        state.total = action.payload.total
      })
      .addCase(fetchCars.rejected, (state, action) => {
        if (action.meta.requestId !== state.requestId || action.meta.aborted) return
        state.status = 'error'
        state.error = action.payload ?? action.error
      })
      .addCase(fetchMakes.pending, (state) => {
        state.makesStatus = 'loading'
      })
      .addCase(fetchMakes.fulfilled, (state, action) => {
        state.makesStatus = 'success'
        state.makes = action.payload
      })
      .addCase(fetchMakes.rejected, (state) => {
        state.makesStatus = 'idle'
      })
  },
})

export const { listParamsChanged, carSaved } = carsSlice.actions
export default carsSlice.reducer

export const selectCars = (state) => state.cars.items
export const selectCarsStatus = (state) => state.cars.status
export const selectCarsError = (state) => state.cars.error
export const selectTotal = (state) => state.cars.total
export const selectPageCount = (state) => Math.max(1, Math.ceil(state.cars.total / state.cars.perPage))
const selectFilters = (state) => state.cars.filters
const selectPage = (state) => state.cars.page
const selectPerPage = (state) => state.cars.perPage

export const selectMakes = createSelector([(state) => state.cars.makes, selectFilters], (makes, { make }) =>
  make && !makes.includes(make) ? [...makes, make].toSorted() : makes,
)

export const selectListSearch = createSelector([selectFilters, selectPage, selectPerPage], toListSearch)
