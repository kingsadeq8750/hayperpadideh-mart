"use client";
import { useCart } from "../context/CartContext";

export default function AddToCartButton({ product }: { product: any }) {
  const { addToCart } = useCart();

  return (
    <button 
      onClick={() => addToCart(product)}
      className="w-full bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border border-blue-100 transition-colors py-2 rounded-lg text-xs md:text-sm font-semibold"
    >
      افزودن به سبد
    </button>
  );
}
