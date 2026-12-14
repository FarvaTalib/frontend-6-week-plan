import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE, persistReducer, persistStore } from 'redux-persist'
import storage from 'redux-persist/es/storage'
import cars from './carsSlice.js'
import favourites from './favouritesSlice.js'

const rootReducer = combineReducers({ cars, favourites })

const persistedReducer = persistReducer(
  { key: 'car-listings-admin', version: 1, storage, whitelist: ['favourites'] },
  rootReducer,
)

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
})

export const persistor = persistStore(store)
