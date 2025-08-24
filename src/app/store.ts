import { configureStore } from '@reduxjs/toolkit';
import { alertsAPI } from '../services/alerts';
import { risksAPI } from '../services/risks';

export const store = configureStore({
  reducer: {
    // Add RTK Query API reducers
    [alertsAPI.reducerPath]: alertsAPI.reducer,
    [risksAPI.reducerPath]: risksAPI.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }).concat(alertsAPI.middleware, risksAPI.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;