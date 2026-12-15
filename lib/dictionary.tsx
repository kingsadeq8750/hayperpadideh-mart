
export const dictionaries = {
  fa: {
    store: "فروشگاه",
    cart: "سبد خرید",
    admin: "پنل مدیریت",
    home: "خانه",
    login: "ورود",
    search: "جستجوی محصول...",
    addToCart: "افزودن به سبد",
    outOfStock: "ناموجود",
    categories: "دسته‌بندی‌ها",
    all: "همه",
    price: "قیمت",
    currency: "تومان",
    profile: "پروفایل",
    logout: "خروج",
    orders: "سفارش‌های من",
    loading: "در حال بارگذاری...",
    language: "زبان",
    english: "انگلیسی",
    persian: "فارسی",
    products: "محصولات",
    quantity: "تعداد",
    total: "مبلغ کل",
    checkout: "تکمیل سفارش",
    continueShopping: "ادامه خرید",
    contact: "تماس با ما"
  },

  en: {
    store: "Store",
    cart: "Shopping Cart",
    admin: "Admin Panel",
    home: "Home",
    login: "Login",
    search: "Search products...",
    addToCart: "Add to Cart",
    outOfStock: "Out of Stock",
    categories: "Categories",
    all: "All",
    price: "Price",
    currency: "Toman",
    profile: "Profile",
    logout: "Logout",
    orders: "My Orders",
    loading: "Loading...",
    language: "Language",
    english: "English",
    persian: "Persian",
    products: "Products",
    quantity: "Quantity",
    total: "Total",
    checkout: "Checkout",
    continueShopping: "Continue Shopping",
    contact: "Contact Us"
  }
} as const;

export type Language = "fa" | "en";

export type TranslationKey = keyof typeof dictionaries.fa;
