"use client";

import { useCart } from "../context/CartContext";
import { ShoppingCart, Check } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

export default function AddToCartButton({ product }: { product: any }) {
  const { addToCart } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  const handleAdd = () => {
    if (isAdded) return;
    
    addToCart(product);
    setIsAdded(true);
    
    // نمایش پیام موفقیت‌آمیز
    toast.success(`${product.name} به سبد خرید اضافه شد`, {
      icon: '🛒',
      style: {
        borderRadius: '12px',
        background: '#333',
        color: '#fff',
      },
    });

    // بعد از ۲ ثانیه دکمه به حالت اول برمی‌گردد
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  return (
    <button 
      onClick={handleAdd}
      className={`w-full py-3 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 ${
        isAdded 
          ? "bg-green-500 text-white shadow-lg shadow-green-200" 
          : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200"
      }`}
    >
      {isAdded ? (
        <>
          <Check size={20} className="animate-bounce" />
          به سبد اضافه شد
        </>
      ) : (
        <>
          <ShoppingCart size={20} />
          افزودن به سبد خرید
        </>
      )}
    </button>
  );
}
