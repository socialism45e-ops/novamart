// Wishlist state provider will go here.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const WishlistContext = createContext(null);
const STORAGE_KEY = "novamart-wishlist";

function getSavedWishlist() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const [wishlist, setWishlist] = useState(getSavedWishlist);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlist));
    } catch (error) {
      console.error("Could not save wishlist:", error);
    }
  }, [wishlist]);

  const addToWishlist = useCallback((product) => {
    if (!product) return;

    const productId = product.id || product._id;
    if (!productId) return;

    setWishlist((previous) => {
      const alreadyExists = previous.some(
        (item) => String(item.id || item._id) === String(productId)
      );

      if (alreadyExists) return previous;

      return [...previous, { ...product, id: productId }];
    });
  }, []);

  const removeFromWishlist = useCallback((productId) => {
    setWishlist((previous) =>
      previous.filter(
        (item) => String(item.id || item._id) !== String(productId)
      )
    );
  }, []);

  const isInWishlist = useCallback(
    (productId) =>
      wishlist.some(
        (item) => String(item.id || item._id) === String(productId)
      ),
    [wishlist]
  );

  const clearWishlist = useCallback(() => {
    setWishlist([]);
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "useWishlist must be used inside a WishlistProvider"
    );
  }

  return context;
}
