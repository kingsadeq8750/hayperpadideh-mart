"use client";

import { useEffect, useState, useRef } from "react";
import { Bell } from "lucide-react";

export default function OrderNotifier() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [lastOrderCount, setLastOrderCount] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // یک صدای MP3 بلند و شبیه به اعلان آیفون
    audioRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
    audioRef.current.volume = 1.0; // حداکثر صدا
    
    const enableAudio = () => {
      // پخش یک باره بی‌صدا برای گرفتن اجازه از مرورگر
      audioRef.current?.play().then(() => {
        audioRef.current?.pause();
        if (audioRef.current) audioRef.current.currentTime = 0;
        setIsEnabled(true);
      }).catch(() => {});
    };

    const checkNewOrders = async () => {
      if (!isEnabled) return;
      try {
        const res = await fetch("/api/orders/new-count");
        const data = await res.json();
        
        // اگر تعداد سفارشات جدید بیشتر شد، صدا رو پخش کن
        if (lastOrderCount !== null && data.count > lastOrderCount) {
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play();
          }
        }
        setLastOrderCount(data.count);
      } catch (e) {}
    };

    // هر 5 ثانیه چک کن
    const interval = setInterval(checkNewOrders, 5000);

    // کاربر با اولین کلیک روی صفحه، اجازه پخش صدا را می‌دهد
    if (!isEnabled) {
      window.addEventListener("click", enableAudio, { once: true });
    }

    return () => clearInterval(interval);
  }, [lastOrderCount, isEnabled]);

  if (isEnabled) return null;

  return (
    <div className="bg-yellow-50 text-yellow-800 p-3 rounded-xl mb-4 text-sm flex items-center justify-between border border-yellow-200 animate-pulse">
      <span className="font-bold">برای دریافت صدای سفارشات جدید، یک بار روی صفحه کلیک کنید.</span>
      <Bell size={18} className="animate-bounce" />
    </div>
  );
}