
import { prisma } from "../../../lib/prisma";
import AdminBarChart from "../../components/AdminBarChart";
import AdminTopProducts from "../../components/AdminTopProducts";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Users,
  ShoppingBag,
  CreditCard,
  Download,
  PieChart as PieIcon,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

type ReportRange = "today" | "7days" | "30days";

const TEHRAN_TIME_ZONE = "Asia/Tehran";

function getTehranParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TEHRAN_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
  };
}

function tehranMidnightToUtc(
  year: number,
  month: number,
  day: number
): Date {
  const guess = new Date(Date.UTC(year, month - 1, day));

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TEHRAN_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(guess);

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  const representedAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );

  const offset = representedAsUtc - guess.getTime();

  return new Date(guess.getTime() - offset);
}

function getTehranDateKey(date: Date): string {
  const { year, month, day } = getTehranParts(date);

  return [
    year,
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

export default async function SalesReportPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/admin/orders");
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (currentUser?.role !== "ADMIN") {
    redirect("/admin/orders");
  }

  const params = await searchParams;

  const allowedRanges: ReportRange[] = [
    "today",
    "7days",
    "30days",
  ];

  const range: ReportRange = allowedRanges.includes(
    params.range as ReportRange
  )
    ? (params.range as ReportRange)
    : "30days";

  const now = new Date();

  const daysCount =
    range === "today" ? 1 : range === "7days" ? 7 : 30;

  // محاسبه شروع بازه بر اساس تقویم و ساعت تهران
  const tehranToday = getTehranParts(now);

  const firstDay = new Date(
    Date.UTC(
      tehranToday.year,
      tehranToday.month - 1,
      tehranToday.day - (daysCount - 1)
    )
  );

  const startYear = firstDay.getUTCFullYear();
  const startMonth = firstDay.getUTCMonth() + 1;
  const startDay = firstDay.getUTCDate();

  const startDate = tehranMidnightToUtc(
    startYear,
    startMonth,
    startDay
  );

  const paidOrderWhere = {
    paymentStatus: "PAID",
    status: { not: "لغو شده" },
    createdAt: {
      gte: startDate,
      lte: now,
    },
  };

  const [
    salesAggregate,
    totalUsers,
    paidOrders,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: paidOrderWhere,
      _sum: {
        total: true,
      },
      _count: {
        id: true,
      },
    }),

    // فقط مشتریان؛ مدیران و کارکنان شمرده نمی‌شوند.
    prisma.user.count({
      where: {
        role: "USER",
      },
    }),

    // سفارش‌ها فقط یک بار خوانده می‌شوند.
    prisma.order.findMany({
      where: paidOrderWhere,
      select: {
        createdAt: true,
        total: true,
        items: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    }),
  ]);

  const totalRevenue = salesAggregate._sum.total ?? 0;
  const totalOrdersCount = salesAggregate._count.id;

  const averageOrderValue =
    totalOrdersCount > 0
      ? totalRevenue / totalOrdersCount
      : 0;

  const productSales: Record<string, number> = {};

  const dailySales: Record<
    string,
    { total: number; count: number }
  > = {};

  for (const order of paidOrders) {
    const dateKey = getTehranDateKey(order.createdAt);

    if (!dailySales[dateKey]) {
      dailySales[dateKey] = {
        total: 0,
        count: 0,
      };
    }

    dailySales[dateKey].total += order.total;
    dailySales[dateKey].count += 1;

    if (Array.isArray(order.items)) {
      for (const rawItem of order.items) {
        if (
          !rawItem ||
          typeof rawItem !== "object" ||
          Array.isArray(rawItem)
        ) {
          continue;
        }

        const item = rawItem as Record<string, unknown>;

        if (
          typeof item.name !== "string" ||
          !item.name.trim() ||
          typeof item.quantity !== "number" ||
          !Number.isSafeInteger(item.quantity) ||
          item.quantity <= 0
        ) {
          continue;
        }

        const productName = item.name.trim();

        productSales[productName] =
          (productSales[productName] || 0) + item.quantity;
      }
    }
  }

  const topProducts = Object.entries(productSales)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const chartData = [];

  for (let i = 0; i < daysCount; i++) {
    const date = new Date(
      Date.UTC(
        startYear,
        startMonth - 1,
        startDay + i
      )
    );

    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();

    const dateKey = [
      year,
      String(month).padStart(2, "0"),
      String(day).padStart(2, "0"),
    ].join("-");

    const dayData = dailySales[dateKey] || {
      total: 0,
      count: 0,
    };

    chartData.push({
      date: date.toLocaleDateString("fa-IR", {
        timeZone: "UTC",
        month: "numeric",
        day: "numeric",
      }),
      total: dayData.total,
      count: dayData.count,
    });
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <ArrowRight size={20} />
          </Link>

          <div>
            <h1 className="text-2xl font-black text-slate-800">
              گزارشات مالی
            </h1>
            <p className="text-sm text-slate-500">
              تحلیل فروش و آمار درآمد
            </p>
          </div>
        </div>

        <a
          href="/api/reports/export"
          download
          className="bg-green-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-200 w-full md:w-auto justify-center"
        >
          <Download size={18} />
          دانلود فایل اکسل سفارشات
        </a>
      </div>

      <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
        <Link
          href="/admin/reports?range=today"
          className={`px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${
            range === "today"
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          امروز
        </Link>

        <Link
          href="/admin/reports?range=7days"
          className={`px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${
            range === "7days"
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          ۷ روز اخیر
        </Link>

        <Link
          href="/admin/reports?range=30days"
          className={`px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${
            range === "30days"
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          ۳۰ روز اخیر
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute -bottom-4 -left-4 text-green-50 opacity-50">
            <Wallet size={80} />
          </div>
          <div className="flex items-center gap-2 text-slate-500 mb-2 relative z-10">
            <CreditCard size={18} className="text-green-500" />
            <span className="text-sm font-bold">مجموع فروش</span>
          </div>
          <span className="text-xl md:text-2xl font-black text-slate-800 relative z-10">
            {totalRevenue.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-slate-400">
              تومان
            </span>
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute -bottom-4 -left-4 text-blue-50 opacity-50">
            <ShoppingBag size={80} />
          </div>
          <div className="flex items-center gap-2 text-slate-500 mb-2 relative z-10">
            <ShoppingBag size={18} className="text-blue-500" />
            <span className="text-sm font-bold">تعداد سفارش</span>
          </div>
          <span className="text-xl md:text-2xl font-black text-slate-800 relative z-10">
            {totalOrdersCount.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-slate-400">
              سفارش
            </span>
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute -bottom-4 -left-4 text-purple-50 opacity-50">
            <TrendingUp size={80} />
          </div>
          <div className="flex items-center gap-2 text-slate-500 mb-2 relative z-10">
            <TrendingUp size={18} className="text-purple-500" />
            <span className="text-sm font-bold">میانگین سفارش</span>
          </div>
          <span className="text-xl md:text-2xl font-black text-slate-800 relative z-10">
            {Math.round(averageOrderValue).toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-slate-400">
              تومان
            </span>
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute -bottom-4 -left-4 text-orange-50 opacity-50">
            <Users size={80} />
          </div>
          <div className="flex items-center gap-2 text-slate-500 mb-2 relative z-10">
            <Users size={18} className="text-orange-500" />
            <span className="text-sm font-bold">تعداد مشتریان</span>
          </div>
          <span className="text-xl md:text-2xl font-black text-slate-800 relative z-10">
            {totalUsers.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-slate-400">
              نفر
            </span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
            <BarChart3 className="text-blue-500" />
            روند فروش
          </h2>
          <AdminBarChart data={chartData} />
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
            <PieIcon className="text-indigo-500" />
            ۵ محصول پرفروش
          </h2>
          <AdminTopProducts data={topProducts} />
        </div>
      </div>
    </div>
  );
}
