import { createSlice } from '@reduxjs/toolkit'

const favouritesSlice = createSlice({
  name: 'favourites',
  initialState: { ids: [] },
  reducers: {
    favouriteToggled(state, action) {
      const index = state.ids.indexOf(action.payload)
      if (index === -1) state.ids.push(action.payload)
      else state.ids.splice(index, 1)
    },
  },
})

export const { favouriteToggled } = favouritesSlice.actions
export default favouritesSlice.reducer

export const selectFavouriteCount = (state) => state.favourites.ids.length
export const selectIsFavourite = (state, id) => state.favourites.ids.includes(id)
