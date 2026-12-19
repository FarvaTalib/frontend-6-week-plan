import { useDispatch, useSelector } from 'react-redux'
import { useLocale } from '../hooks/useLocale.js'
import { favouriteToggled, selectIsFavourite } from '../store/favouritesSlice.js'

function FavouriteButton({ car }) {
  const saved = useSelector((state) => selectIsFavourite(state, car.id))
  const dispatch = useDispatch()
  const { t } = useLocale()

  return (
    <button type="button" className="favourite" aria-pressed={saved} aria-label={t('car.saveLabel', { title: car.title })} onClick={() => dispatch(favouriteToggled(car.id))}>
      {saved ? '♥' : '♡'}
    </button>
  )
}

export default FavouriteButton
