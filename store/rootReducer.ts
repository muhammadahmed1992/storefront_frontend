import { combineReducers } from "@reduxjs/toolkit";
import productReducer from "@/store/slices/productSlice";
import userReducer from "@/store/slices/userSlice";
import cartReducer from "@/store/slices/cartSlice";
import wishlistReducer from "@/store/slices/wishlistSlice";
import brandReducer from "@/store/slices/brandSlice";
import reviewReducer from "@/store/slices/reviewSlice";

export const rootReducer = combineReducers({
  products: productReducer,
  user: userReducer,
  cart: cartReducer,
  wishlist: wishlistReducer,
  brands: brandReducer,
  reviews: reviewReducer,
});
