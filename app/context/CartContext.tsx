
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

const MAX_CART_ITEMS = 100;
const MAX_QUANTITY = 999;
const MAX_NAME_LENGTH = 200;
const MAX_IMAGE_LENGTH = 2048;
const MAX_CATEGORY_LENGTH = 100;
const MAX_STORAGE_LENGTH = 500_000;
const MAX_NORMALIZE_ENTRIES = 500;

const CartContext = createContext<CartContextType | undefined>(
  undefined
);

function isValidProduct(value: unknown): value is Product {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    Number.isSafeInteger(item.id) &&
    (item.id as number) > 0 &&
    typeof item.name === "string" &&
    item.name.trim().length > 0 &&
    item.name.length <= MAX_NAME_LENGTH &&
    Number.isSafeInteger(item.price) &&
    (item.price as number) >= 0 &&
    (item.image === undefined ||
      item.image === null ||
      (typeof item.image === "string" &&
        item.image.length <= MAX_IMAGE_LENGTH)) &&
    (item.category === undefined ||
      (typeof item.category === "string" &&
        item.category.length <= MAX_CATEGORY_LENGTH))
  );
}

function isValidCartItem(value: unknown): value is CartItem {
  if (!isValidProduct(value)) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    Number.isSafeInteger(item.quantity) &&
    (item.quantity as number) >= 1 &&
    (item.quantity as number) <= MAX_QUANTITY
  );
}

function hasSafeTotal(items: CartItem[]): boolean {
  let sum = 0;

  for (const item of items) {
    const itemTotal = item.price * item.quantity;

    if (!Number.isSafeInteger(itemTotal)) {
      return false;
    }

    sum += itemTotal;

    if (!Number.isSafeInteger(sum)) {
      return false;
    }
  }

  return true;
}

function normalizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const items = new Map<number, CartItem>();

  for (const entry of value.slice(0, MAX_NORMALIZE_ENTRIES)) {
    if (!isValidCartItem(entry)) {
      continue;
    }

    const existing = items.get(entry.id);

    if (existing) {
      const newQuantity = existing.quantity + entry.quantity;

      if (newQuantity > MAX_QUANTITY) {
        continue;
      }

      const updatedItem = {
        ...existing,
        quantity: newQuantity,
      };

      const candidate = Array.from(items.values()).map((item) =>
        item.id === entry.id ? updatedItem : item
      );

      if (hasSafeTotal(candidate)) {
        items.set(entry.id, updatedItem);
      }

      continue;
    }

    if (items.size >= MAX_CART_ITEMS) {
      continue;
    }

    const newItem: CartItem = {
      id: entry.id,
      name: entry.name,
      price: entry.price,
      image: entry.image,
      category: entry.category,
      quantity: entry.quantity,
    };

    const candidate = [...items.values(), newItem];

    if (hasSafeTotal(candidate)) {
      items.set(entry.id, newItem);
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

      if (savedCart && savedCart.length <= MAX_STORAGE_LENGTH) {
        const parsed: unknown = JSON.parse(savedCart);
        setCart(normalizeCart(parsed));
      } else if (savedCart) {
        localStorage.removeItem("hayper_cart");
      }
    } catch {
      setCart([]);

      try {
        localStorage.removeItem("hayper_cart");
      } catch {
        // خطای localStorage نباید برنامه را متوقف کند.
      }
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
    if (!isValidProduct(product)) {
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.id === product.id
      );

      let nextCart: CartItem[];

      if (existing) {
        if (existing.quantity >= MAX_QUANTITY) {
          return prev;
        }

        nextCart = prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        if (prev.length >= MAX_CART_ITEMS) {
          return prev;
        }

        const newItem: CartItem = {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: 1,
        };

        nextCart = [...prev, newItem];
      }

      return hasSafeTotal(nextCart) ? nextCart : prev;
    });
  };

  const removeFromCart = (id: number) => {
    if (!Number.isSafeInteger(id) || id <= 0) {
      return;
    }

    setCart((prev) =>
      prev.filter((item) => item.id !== id)
    );
  };

  const updateQuantity = (
    id: number,
    quantity: number
  ) => {
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !Number.isSafeInteger(quantity)
    ) {
      return;
    }

    if (quantity < 1) {
      removeFromCart(id);
      return;
    }

    if (quantity > MAX_QUANTITY) {
      return;
    }

    setCart((prev) => {
      const nextCart = prev.map((item) =>
        item.id === id
          ? { ...item, quantity }
          : item
      );

      return hasSafeTotal(nextCart) ? nextCart : prev;
    });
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
