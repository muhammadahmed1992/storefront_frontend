import { configureStore } from "@reduxjs/toolkit";
import { rootReducer } from "@/store/rootReducer";
import { guestCartMiddleware } from "@/store/guestCartMiddleware";
import { feedbackListener } from "@/store/feedbackListener";

/**
 * Store factory — App Router renders per request on the server,
 * so a new store is created per request/mount instead of a global singleton.
 */
export function makeStore() {
  return configureStore({
    reducer: rootReducer,
    // Redux DevTools are enabled automatically outside production.
    devTools: process.env.NODE_ENV !== "production",
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .concat(guestCartMiddleware)
        .prepend(feedbackListener.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
