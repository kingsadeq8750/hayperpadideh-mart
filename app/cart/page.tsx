"use client";

import { useCart } from "../context/CartContext";
import Link from "next/link";

export default function CartPage() {
  const { cart, removeFromCart, total, clearCart } = useCart();

  if (cart.length === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>سبد خرید شما خالی است! 🍎</h1>
        <Link href="/" style={{ color: 'blue', textDecoration: 'underline' }}>بازگشت به فروشگاه</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>سبد خرید 🛒</h1>
      <ul style={{ listStyleType: 'none', padding: 0 }}>
        {cart.map((item) => (
          <li key={item.id} style={{ borderBottom: '1px solid #eee', padding: '10px 0', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <strong>{item.name}</strong> - {item.quantity} عدد
            </div>
            <div>
              {(item.price * item.quantity).toLocaleString("fa-IR")} تومان
              <button onClick={() => removeFromCart(item.id)} style={{ marginRight: '10px', color: 'red', cursor: 'pointer' }}>حذف</button>
            </div>
          </li>
        ))}
      </ul>
      
      <h2>جمع کل: {total.toLocaleString("fa-IR")} تومان</h2>
      
      <div style={{ marginTop: '20px' }}>
        <button onClick={clearCart} style={{ padding: '10px', marginLeft: '10px', cursor: 'pointer' }}>خالی کردن سبد</button>
        <button style={{ padding: '10px', backgroundColor: 'green', color: 'white', border: 'none', cursor: 'pointer' }}>ثبت سفارش (به زودی)</button>
      </div>
    </div>
  );
}
