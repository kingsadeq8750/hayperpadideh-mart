
"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

type Product = {
  id: number;
  name: string;
  price: number;
  image?: string | null;
  category?: string;
};

type CartItem = Product & {
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  total: number;
};

const CartContext = createContext<CartContextType | undefined>(
  undefined
);

function isValidCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    Number.isSafeInteger(item.id) &&
    (item.id as number) > 0 &&
    typeof item.name === "string" &&
    item.name.trim().length > 0 &&
    Number.isSafeInteger(item.price) &&
    (item.price as number) >= 0 &&
    Number.isSafeInteger(item.quantity) &&
    (item.quantity as number) > 0 &&
    (item.image === undefined ||
      item.image === null ||
      typeof item.image === "string") &&
    (item.category === undefined ||
      typeof item.category === "string")
  );
}

function normalizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const items = new Map<number, CartItem>();

  for (const entry of value) {
    if (!isValidCartItem(entry)) {
      continue;
    }

    const existing = items.get(entry.id);

    if (existing) {
      const newQuantity = existing.quantity + entry.quantity;

      if (Number.isSafeInteger(newQuantity)) {
        existing.quantity = newQuantity;
      }
    } else {
      items.set(entry.id, {
        id: entry.id,
        name: entry.name,
        price: entry.price,
        image: entry.image,
        category: entry.category,
        quantity: entry.quantity,
      });
    }
  }

  return Array.from(items.values());
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("hayper_cart");

      if (savedCart) {
        const parsed: unknown = JSON.parse(savedCart);
        setCart(normalizeCart(parsed));
      }
    } catch {
      setCart([]);
    } finally {
      setIsMounted(true);
    }
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    try {
      localStorage.setItem("hayper_cart", JSON.stringify(cart));
    } catch {
      // خطای ذخیره‌سازی نباید باعث توقف فروشگاه شود.
    }
  }, [cart, isMounted]);

  const addToCart = (product: Product) => {
    if (
      !Number.isSafeInteger(product.id) ||
      product.id <= 0 ||
      typeof product.name !== "string" ||
      !product.name.trim() ||
      !Number.isSafeInteger(product.price) ||
      product.price < 0
    ) {
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.id === product.id
      );

      if (existing) {
        const newQuantity = existing.quantity + 1;

        if (!Number.isSafeInteger(newQuantity)) {
          return prev;
        }

        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        );
      }

      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: number) => {
    setCart((prev) =>
      prev.filter((item) => item.id !== id)
    );
  };

  const updateQuantity = (
    id: number,
    quantity: number
  ) => {
    if (!Number.isSafeInteger(quantity)) {
      return;
    }

    if (quantity < 1) {
      removeFromCart(id);
      return;
    }

    setCart((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used within CartProvider"
    );
  }

  return context;
}
