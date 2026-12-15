
"use client";

import { useCart } from "../context/CartContext";
import Link from "next/link";
import Image from "next/image";
import {
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  ShoppingBasket,
  Apple,
  Beef,
  ArrowRight,
} from "lucide-react";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, total, clearCart } = useCart();

  const shippingCost = total > 500000 ? 0 : 50000;
  const finalTotal = total + shippingCost;

  // ================== بخش سبد خرید خالی ==================
  if (cart.length === 0) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center p-6 relative overflow-hidden" dir="rtl">

        {/* افکت‌های پس‌زمینه */}
        <div className="absolute top-20 right-10 text-6xl opacity-10 animate-bounce delay-100">🍎</div>
        <div className="absolute bottom-40 left-10 text-6xl opacity-10 animate-pulse">🥩</div>
        <div className="absolute top-1/3 left-20 text-5xl opacity-10 animate-bounce delay-300">🥦</div>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="bg-gradient-to-br from-blue-100 to-indigo-100 p-8 rounded-full mb-6 shadow-inner border-4 border-white shadow-blue-50">
            <ShoppingBasket size={80} className="text-blue-500" strokeWidth={1.5} />
          </div>

          <h1 className="text-2xl md:text-3xl font-black text-slate-800 mb-3">سبد خرید شما خالی است!</h1>
          <p className="text-slate-500 max-w-sm mb-8 leading-relaxed">
            به نظر می‌رسد هنوز محصولی انتخاب نکرده‌اید. می‌توانید از میان تازه‌ترین میوه‌ها و گوشت‌ها انتخاب کنید.
          </p>

          <Link
            href="/"
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 flex items-center gap-2 hover:-translate-y-1"
          >
            شروع خرید
            <ArrowLeft size={20} />
          </Link>
        </div>
      </div>
    );
  }

  // ================== بخش سبد خرید پر ==================
  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24" dir="rtl">

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black text-slate-800">سبد خرید شما</h1>
        <button onClick={clearCart} className="text-sm text-red-500 font-bold hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1">
          <Trash2 size={16} />
          حذف همه
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => (
            <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex gap-4 items-center transition-shadow hover:shadow-md">

              <div className="w-20 h-20 bg-slate-50 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-100">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={80}
                    height={80}
                    unoptimized
                    className="w-full h-full object-cover"
                  />
                ) : item.category === "میوه" ? (
                  <Apple size={32} className="text-green-500" />
                ) : item.category === "گوشت" ? (
                  <Beef size={32} className="text-red-500" />
                ) : (
                  <ShoppingBasket size={32} className="text-blue-500" />
                )}
              </div>

              <div className="flex-grow">
                <h3 className="font-bold text-slate-800 text-sm md:text-base mb-1">{item.name}</h3>
                <span className="text-blue-600 font-black text-sm md:text-base">{item.price.toLocaleString("fa-IR")} <span className="text-[10px] text-slate-500 font-normal">تومان</span></span>
              </div>

              <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-1 border border-slate-200">
                <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center text-blue-600 hover:bg-white rounded-lg shadow-sm transition-all active:scale-90">
                  <Plus size={16} />
                </button>
                <span className="font-bold text-slate-800 w-4 text-center">{item.quantity}</span>
                <button onClick={() => item.quantity > 1 ? updateQuantity(item.id, item.quantity - 1) : removeFromCart(item.id)} className="w-8 h-8 flex items-center justify-center text-red-500 hover:bg-white rounded-lg shadow-sm transition-all active:scale-90">
                  <Minus size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 sticky top-6">
            <h2 className="font-bold text-slate-800 mb-4 pb-4 border-b border-slate-100">خلاصه سفارش</h2>

            <div className="space-y-3 text-sm text-slate-600 mb-4">
              <div className="flex justify-between">
                <span>مبلغ کالاها:</span>
                <span className="font-bold">{total.toLocaleString("fa-IR")} تومان</span>
              </div>
              <div className="flex justify-between">
                <span>هزینه ارسال:</span>
                {shippingCost === 0 ? (
                  <span className="font-bold text-green-600">ارسال رایگان</span>
                ) : (
                  <span className="font-bold">{shippingCost.toLocaleString("fa-IR")} تومان</span>
                )}
              </div>
            </div>

            {total < 500000 && (
              <div className="bg-blue-50 text-blue-700 text-xs p-3 rounded-xl mb-4 font-bold border border-blue-100 flex items-center gap-2">
                <span className="text-lg">💡</span>
                با خرید {(500000 - total).toLocaleString("fa-IR")} تومان بیشتر، ارسال رایگان می‌شود!
              </div>
            )}

            <div className="flex justify-between items-center mb-6 pt-4 border-t border-slate-100">
              <span className="font-bold text-slate-800">مبلغ نهایی:</span>
              <span className="text-xl font-black text-green-600">{finalTotal.toLocaleString("fa-IR")} <span className="text-xs">تومان</span></span>
            </div>

            <Link href="/checkout" className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 hover:-translate-y-1">
              ادامه و ثبت سفارش
              <ArrowLeft size={18} />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
