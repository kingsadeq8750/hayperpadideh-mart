"use client";

import { useCart } from "../context/CartContext";
import { ShoppingCart, Check, Ban } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

export default function AddToCartButton({ product }: { product: any }) {
  const { addToCart, cart } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  // چک کردن اینکه آیا محصول ناموجود است یا خیر
  const isOutOfStock = !product.isActive || product.stock <= 0;
  
  // چک کردن اینکه آیا تعداد موجود در سبد از موجودی انبار بیشتر شده یا خیر
  const cartItem = cart.find(item => item.id === product.id);
  const cartQuantity = cartItem ? cartItem.quantity : 0;
  const isMaxReached = cartQuantity >= product.stock;

  const handleAdd = () => {
    if (isOutOfStock) return;
    if (isMaxReached) {
      toast.error(`حداکثر موجودی این محصول ${product.stock} عدد است.`);
      return;
    }

    addToCart(product);
    setIsAdded(true);
    
    toast.success(`${product.name} به سبد خرید اضافه شد`, {
      icon: '🛒',
      style: { borderRadius: '12px', background: '#333', color: '#fff' },
    });

    setTimeout(() => setIsAdded(false), 2000);
  };

  if (isOutOfStock) {
    return (
      <button disabled className="w-full py-3 rounded-xl font-bold bg-slate-100 text-slate-400 flex items-center justify-center gap-2 cursor-not-allowed mt-2">
        <Ban size={20} />
        ناموجود
      </button>
    );
  }

  return (
    <button 
      onClick={handleAdd}
      disabled={isMaxReached}
      className={`w-full py-3 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 mt-2 ${
        isMaxReached ? "bg-slate-100 text-slate-400 cursor-not-allowed" :
        isAdded ? "bg-green-500 text-white shadow-lg shadow-green-200" : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200"
      }`}
    >
      {isMaxReached ? "بیشتر از موجودی" : isAdded ? (
        <><Check size={20} /> اضافه شد</>
      ) : (
        <><ShoppingCart size={20} /> افزودن به سبد</>
      )}
    </button>
  );
}