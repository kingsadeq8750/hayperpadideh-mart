"use client";

import { useEffect, useState, useRef } from "react";
import { Bell } from "lucide-react";

export default function OrderNotifier() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [lastOrderCount, setLastOrderCount] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
    
    const enableAudio = () => {
      audioRef.current?.play().then(() => {
        audioRef.current?.pause();
        setIsEnabled(true);
      }).catch(() => {});
    };

    const checkNewOrders = async () => {
      if (!isEnabled) return;
      try {
        const res = await fetch("/api/orders/new-count");
        const data = await res.json();
        if (lastOrderCount !== null && data.count > lastOrderCount) {
          audioRef.current?.play();
        }
        setLastOrderCount(data.count);
      } catch (e) {}
    };

    const interval = setInterval(checkNewOrders, 10000);

    if (!isEnabled) {
      window.addEventListener("click", enableAudio, { once: true });
    }

    return () => clearInterval(interval);
  }, [lastOrderCount, isEnabled]);

  if (isEnabled) return null;

  return (
    <div className="bg-yellow-50 text-yellow-800 p-3 rounded-xl mb-4 text-sm flex items-center justify-between border border-yellow-200">
      <span>برای دریافت صدای سفارشات جدید، یک بار روی صفحه کلیک کنید.</span>
      <Bell size={18} className="animate-pulse" />
    </div>
  );
}