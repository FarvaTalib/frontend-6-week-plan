import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  PER_PAGE,
  fetchCars,
  fetchMakes,
  listParamsChanged,
  selectCars,
  selectCarsError,
  selectCarsStatus,
  selectListSearch,
  selectMakes,
  selectPageCount,
  selectTotal,
  toListSearch,
} from '../store/carsSlice.js'
import { useDebounce } from './useDebounce.js'

export function useCarList({ query, make, body = '', sort, page, perPage = PER_PAGE }) {
  const dispatch = useDispatch()
  const debouncedQuery = useDebounce(query, 300)
  const cars = useSelector(selectCars)
  const status = useSelector(selectCarsStatus)
  const error = useSelector(selectCarsError)
  const total = useSelector(selectTotal)
  const pageCount = useSelector(selectPageCount)
  const makes = useSelector(selectMakes)
  const loadedSearch = useSelector(selectListSearch)

  useEffect(() => {
    dispatch(fetchMakes())
  }, [dispatch])

  useEffect(() => {
    dispatch(listParamsChanged({ filters: { q: debouncedQuery, make, body, sort }, page, perPage }))
    const request = dispatch(fetchCars())
    return () => request.abort()
  }, [dispatch, debouncedQuery, make, body, sort, page, perPage])

  const isCurrent = query === debouncedQuery && loadedSearch === toListSearch({ q: query, make, body, sort }, page, perPage)
  const listStatus = isCurrent && status !== 'idle' ? status : 'loading'

  return { cars, status: listStatus, error, total, pageCount, makes, retry: () => dispatch(fetchCars()) }
}
