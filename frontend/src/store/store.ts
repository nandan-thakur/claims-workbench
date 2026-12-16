import { configureStore } from '@reduxjs/toolkit';
import { claimsApi } from './claimsApi';
import workbenchReducer from './workbenchSlice';

export const store = configureStore({
  reducer: {
    workbench: workbenchReducer,
    [claimsApi.reducerPath]: claimsApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(claimsApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
