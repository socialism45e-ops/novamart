
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
} from "react";

const CartContext = createContext(null);

const STORAGE_KEY = "novamart-cart";

function getProductId(product) {
  return product?._id ?? product?.id ?? null;
}

function normalizeProduct(product) {
  const productId = getProductId(product);

  if (productId === null || productId === undefined || productId === "") {
    throw new Error("Product ID is missing.");
  }

  return {
    ...product,
    id: String(productId),
    _id: String(productId),
    price: Number(product.price) || 0,
  };
}

function loadCart() {
  try {
    const savedCart = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(savedCart)) return [];

    return savedCart
      .filter((item) => getProductId(item) !== null)
      .map((item) => ({
        ...normalizeProduct(item),
        quantity: Math.max(1, Number(item.quantity) || 1),
        size: item.size ?? null,
      }));
  } catch (error) {
    console.error("Unable to load cart:", error);
    return [];
  }
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(loadCart);

  // Save cart whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(cartItems)
      );
    } catch (error) {
      console.error("Unable to save cart:", error);
    }
  }, [cartItems]);

  // Add product to cart
  const addToCart = useCallback((product, quantity = 1, size = null) => {
    const normalizedProduct = normalizeProduct(product);

    const productId = normalizedProduct.id;
    const safeQuantity = Math.max(1, Number(quantity) || 1);

    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) =>
          String(item.id) === productId &&
          (item.size ?? null) === size
      );

      if (existingItem) {
        return currentItems.map((item) =>
          String(item.id) === productId &&
          (item.size ?? null) === size
            ? {
                ...item,
                quantity:
                  (Number(item.quantity) || 1) + safeQuantity,
              }
            : item
        );
      }

      return [
        ...currentItems,
        {
          ...normalizedProduct,
          quantity: safeQuantity,
          size,
        },
      ];
    });

    return true;
  }, []);

  // Remove product from cart
  const removeFromCart = useCallback((id, size = null) => {
    setCartItems((currentItems) =>
      currentItems.filter(
        (item) =>
          !(
            String(item.id) === String(id) &&
            (item.size ?? null) === size
          )
      )
    );
  }, []);

  // Update product quantity
  const updateQuantity = useCallback((id, size, quantity) => {
    const safeQuantity = Math.max(1, Number(quantity) || 1);

    setCartItems((currentItems) =>
      currentItems.map((item) =>
        String(item.id) === String(id) &&
        (item.size ?? null) === size
          ? {
              ...item,
              quantity: safeQuantity,
            }
          : item
      )
    );
  }, []);

  // Clear entire cart
  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  // Total number of products
  const cartCount = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total + (Number(item.quantity) || 0),
        0
      ),
    [cartItems]
  );

  // Total cart price
  const cartTotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total +
          (Number(item.price) || 0) *
            (Number(item.quantity) || 0),
        0
      ),
    [cartItems]
  );

  const value = {
    cartItems,
    cartCount,
    cartTotal,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}
