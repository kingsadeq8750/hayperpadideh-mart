"use client";

import { useCart } from "../context/CartContext";
import Link from "next/link";

export default function CartPage() {
  const { cart, removeFromCart, total, clearCart } = useCart();

  if (cart.length === 0) {
    return (
      <div className="p-10 text-center mt-10" dir="rtl">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">سبد خرید شما خالی است! 🍎</h1>
        <Link href="/" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors">
          بازگشت به فروشگاه
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 mb-20 md:mb-8" dir="rtl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">سبد خرید 🛒</h1>
      
      <ul className="space-y-4">
        {cart.map((item) => (
          <li key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
            <div>
              <strong className="text-gray-800 block">{item.name}</strong>
              <span className="text-sm text-gray-500">{item.quantity} عدد</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-bold text-gray-900">{(item.price * item.quantity).toLocaleString("fa-IR")} تومان</span>
              <button onClick={() => removeFromCart(item.id)} className="text-red-500 text-sm hover:underline">حذف</button>
            </div>
          </li>
        ))}
      </ul>
      
      <div className="mt-8 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
          <span className="text-lg font-bold text-gray-800">جمع کل:</span>
          <span className="text-xl font-extrabold text-green-600">{total.toLocaleString("fa-IR")} تومان</span>
        </div>
        
        <div className="flex gap-4">
          <button onClick={clearCart} className="px-4 py-3 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors">
            خالی کردن سبد
          </button>
          <Link href="/checkout" className="flex-grow text-center bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition-colors shadow-sm">
            ادامه و ثبت سفارش
          </Link>
        </div>
      </div>
    </div>
  );
}
