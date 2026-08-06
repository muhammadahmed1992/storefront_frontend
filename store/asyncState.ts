import type { ActionReducerMapBuilder, AsyncThunk } from "@reduxjs/toolkit";

export type AsyncStatus = "idle" | "loading" | "succeeded" | "failed";

/** Uniform shape for any async piece of state. */
export interface AsyncState<T> {
  data: T;
  status: AsyncStatus;
  error: string | null;
}

export function initialAsyncState<T>(data: T): AsyncState<T> {
  return { data, status: "idle", error: null };
}

/**
 * Wire pending/fulfilled/rejected of a thunk into one AsyncState slot.
 * Removes the three-case boilerplate from every extraReducer.
 */
export function addAsyncCases<State, Arg, Slot, Payload extends Slot>(
  builder: ActionReducerMapBuilder<State>,
  thunk: AsyncThunk<Payload, Arg, { rejectValue: string }>,
  selectSlot: (state: State) => AsyncState<Slot>
) {
  builder
    .addCase(thunk.pending, (state) => {
      const slot = selectSlot(state as State);
      slot.status = "loading";
      slot.error = null;
    })
    .addCase(thunk.fulfilled, (state, action) => {
      const slot = selectSlot(state as State);
      slot.status = "succeeded";
      slot.data = action.payload;
    })
    .addCase(thunk.rejected, (state, action) => {
      const slot = selectSlot(state as State);
      slot.status = "failed";
      slot.error = action.payload ?? action.error.message ?? "Request failed";
    });
}
