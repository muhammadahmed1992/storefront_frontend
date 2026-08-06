import { combineReducers } from "@reduxjs/toolkit";
import productReducer from "@/store/slices/productSlice";
import userReducer from "@/store/slices/userSlice";

export const rootReducer = combineReducers({
  products: productReducer,
  user: userReducer,
});
