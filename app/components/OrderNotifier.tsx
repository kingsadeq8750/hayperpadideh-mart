"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function OrderNotifier() {
  const router = useRouter();
  const lastOrderCountRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isAudioUnlocked = useRef(false);

  useEffect(() => {
    // صدای اعلان
    audioRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
    audioRef.current.volume = 1.0;

    // ترفند دور زدن محدودیت مرورگر: با اولین لمس یا کلیک کاربر، صدا را آنلاک می‌کنیم
    const unlockAudio = () => {
      if (!isAudioUnlocked.current && audioRef.current) {
        audioRef.current.volume = 0; // اول بی‌صدا پخش میکنیم
        audioRef.current.play().then(() => {
          audioRef.current?.pause();
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.volume = 1.0; // بعد صداش رو زیاد میکنیم
          }
          isAudioUnlocked.current = true;
        }).catch(() => {});
      }
    };
    
    window.addEventListener("click", unlockAudio);
    window.addEventListener("touchstart", unlockAudio);

    const checkNewOrders = async () => {
      try {
        const res = await fetch("/api/orders/new-count");
        const data = await res.json();
        
        // اگر تعداد سفارشات تغییر کرد
        if (lastOrderCountRef.current !== null && data.count !== lastOrderCountRef.current) {
          
          // ۱. لیست را بدون رفرش کل صفحه آپدیت کن
          router.refresh(); 
          
          // ۲. اگر سفارش جدید بود (نه کم شدن) و صدا آنلاک شده بود، صدا بزن
          if (data.count > lastOrderCountRef.current && isAudioUnlocked.current && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play();
          }
        }
        
        lastOrderCountRef.current = data.count;
        
      } catch (e) {}
    };

    // شروع چک کردن هر ۵ ثانیه
    checkNewOrders();
    const interval = setInterval(checkNewOrders, 5000);

    return () => {
      clearInterval(interval);
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, [router]);

  // هیچ متنی نمایش داده نمی‌شود
  return null;
}