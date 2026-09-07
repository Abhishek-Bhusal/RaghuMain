import { createSlice } from '@reduxjs/toolkit';

const getInitialState = () => {
  try {
    const raw = localStorage.getItem('wishlistItems');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const initialState = {
  wishlistItems: getInitialState(),
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    toggleWishlist: (state, action) => {
      const item = action.payload;
      const exists = state.wishlistItems.some((x) => x.productId === item.productId);
      if (exists) {
        state.wishlistItems = state.wishlistItems.filter((x) => x.productId !== item.productId);
      } else {
        state.wishlistItems.push(item);
      }
      localStorage.setItem('wishlistItems', JSON.stringify(state.wishlistItems));
    },
    removeFromWishlist: (state, action) => {
      state.wishlistItems = state.wishlistItems.filter((x) => x.productId !== action.payload);
      localStorage.setItem('wishlistItems', JSON.stringify(state.wishlistItems));
    },
    replaceWishlist: (state, action) => {
      state.wishlistItems = action.payload;
      localStorage.setItem('wishlistItems', JSON.stringify(state.wishlistItems));
    },
  },
});

export const { toggleWishlist, removeFromWishlist, replaceWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
