import { CheckCircle2, Clock, Bike, Home, XCircle } from "lucide-react";

export default function OrderStatusStepper({ status, prepTime }: { status: string, prepTime?: string | null }) {
  // مراحل سفارش
  const steps = [
    { key: "جدید", label: "ثبت شد", icon: CheckCircle2 },
    { key: "در حال آماده‌سازی", label: "آماده‌سازی", icon: Clock },
    { key: "ارسال شده", label: "ارسال", icon: Bike },
    { key: "تحویل داده شده", label: "تحویل", icon: Home },
  ];

  // اگر سفارش لغو شده بود، یک ظاهر خاص نشان بده
  if (status === "لغو شده") {
    return (
      <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3 mt-4">
        <XCircle className="text-red-500" size={24} />
        <div>
          <span className="font-bold text-red-700 block">این سفارش لغو شده است.</span>
          <span className="text-xs text-red-500">در صورت پرداخت آنلاین، مبلغ تا ۷۲ ساعت آینده بازگردانده می‌شود.</span>
        </div>
      </div>
    );
  }

  // پیدا کردن ایندکس مرحله فعلی
  const currentIndex = steps.findIndex((step) => step.key === status);
  // اگر وضعیت در لیست نبود (مثلاً "در حال بررسی")، مرحله اول را فعال در نظر می‌گیریم
  const activeIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div className="mt-6 mb-2">
      <div className="relative flex justify-between">
        {/* خط پشت سر هم */}
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-100 -z-10 rounded-full transform -translate-y-1/2"></div>
        
        {/* خط سبز (پیشرفت) */}
        <div 
          className="absolute top-1/2 right-0 h-1 bg-green-500 -z-10 rounded-full transform -translate-y-1/2 transition-all duration-500 ease-in-out"
          style={{ width: `${(activeIndex / (steps.length - 1)) * 100}%` }}
        ></div>

        {steps.map((step, index) => {
          const isCompleted = index <= activeIndex;
          const isCurrent = index === activeIndex;
          const Icon = step.icon;

          return (
            <div key={step.key} className="flex flex-col items-center gap-2 bg-white px-1">
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300 ${
                  isCompleted ? "bg-green-500 text-white shadow-md shadow-green-200" : "bg-slate-100 text-slate-400"
                } ${isCurrent && status !== 'تحویل داده شده' ? 'ring-4 ring-green-100 animate-pulse' : ''}`}
              >
                <Icon size={16} />
              </div>
              <span className={`text-[10px] font-bold ${isCompleted ? "text-green-600" : "text-slate-400"}`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* نمایش زمان آماده‌سازی اگر در این مرحله هستیم */}
      {status === "در حال آماده‌سازی" && prepTime && (
        <div className="mt-4 bg-blue-50 text-blue-700 text-xs font-bold p-2 rounded-lg text-center border border-blue-100">
          زمان تقریبی آماده‌سازی: {prepTime}
        </div>
      )}
    </div>
  );
}