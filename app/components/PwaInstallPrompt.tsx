"use client";

import { useEffect, useState } from "react";

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // ۱. تشخیص اینکه آیا کاربر با آیفون وارد شده است
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    // ۲. تشخیص اینکه آیا اپلیکیشن از قبل نصب شده است
    const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    setIsStandalone(isStandaloneMode);

    // ۳. گوش دادن به رویداد نصب در اندروید
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true); // نمایش بنر در اندروید
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // اگر آیفون بود و نصب نشده بود، بنر را نشان بده
    if (isIOSDevice && !isStandaloneMode) {
      setTimeout(() => setShowPrompt(true), 3000); // بعد از ۳ ثانیه نمایش بده
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = () => {
    if (isIOS) {
      alert("برای نصب در آیفون:\n۱. روی آیکون Share (اشتراک‌گذاری) در پایین صفحه ضربه بزنید.\n۲. گزینه Add to Home Screen (افزودن به صفحه اصلی) را انتخاب کنید.");
    } else if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the A2HS prompt');
        }
        setDeferredPrompt(null);
        setShowPrompt(false);
      });
    }
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 bg-white border-2 border-blue-500 rounded-2xl shadow-2xl p-4 z-50 flex flex-col gap-3" dir="rtl">
      <div className="flex items-center gap-3">
        <div className="bg-blue-50 p-2 rounded-xl text-blue-600">
          {/* آیکون‌های اندروید و اپل */}
          {isIOS ? (
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4483-.9993.9993-.9993c.5511 0 .9993.4483.9993.9993s-.4482.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4483.9993.9993s-.4482.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5902 8.2443 13.8533 7.8555 12 7.8555s-3.5902.3888-5.1367 1.0926L4.841 5.445a.416.416 0 00-.5676-.1521.416.416 0 00-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3432-4.1021-2.6889-7.5743-6.1185-9.4396"/></svg>
          )}
        </div>
        <div className="flex-grow">
          <h3 className="font-bold text-slate-800 text-sm">نصب اپلیکیشن هایپر پدیده</h3>
          <p className="text-xs text-slate-500 mt-1">برای دسترسی سریع‌تر، اپلیکیشن ما را روی گوشی خود نصب کنید.</p>
        </div>
      </div>
      
      <div className="flex gap-2">
        <button 
          onClick={handleInstallClick}
          className="flex-grow bg-blue-600 text-white py-2 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors"
        >
          نصب برنامه
        </button>
        <button 
          onClick={() => setShowPrompt(false)}
          className="px-4 bg-slate-100 text-slate-600 py-2 rounded-xl text-sm font-bold hover:bg-slate-200 transition-colors"
        >
          بعداً
        </button>
      </div>
    </div>
  );
}
