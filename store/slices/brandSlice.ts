import { createSlice } from "@reduxjs/toolkit";
import {
  addAsyncCases,
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import { fetchBrands } from "@/services/thunks/brandThunks";
import type { BrandListItem } from "@/lib/api-types";
import type { RootState } from "@/store";

interface BrandsState {
  all: AsyncState<BrandListItem[]>;
}

const initialState: BrandsState = {
  all: initialAsyncState<BrandListItem[]>([]),
};

const brandSlice = createSlice({
  name: "brands",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    addAsyncCases(builder, fetchBrands, (s) => s.all);
  },
});

export default brandSlice.reducer;

export const selectAllBrands = (state: RootState) => state.brands.all;
