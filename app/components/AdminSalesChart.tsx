"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// تعریف نوع داده‌هایی که از سرور می‌آیند
type ChartData = {
  name: string; // روز هفته (مثلاً: شنبه)
  total: number; // مجموع فروش آن روز
};

export default function AdminSalesChart({ data }: { data: ChartData[] }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 w-full h-[350px]" dir="rtl">
      <h2 className="text-lg font-bold text-slate-800 mb-6">نمودار فروش ۷ روز اخیر</h2>
      
      <div className="w-full h-[250px]" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis 
              dataKey="name" 
              tick={{ fill: '#64748b', fontSize: 12 }} 
              axisLine={false} 
              tickLine={false} 
              dy={10}
            />
            <YAxis 
              tick={{ fill: '#64748b', fontSize: 12 }} 
              axisLine={false} 
              tickLine={false}
              tickFormatter={(value) => value === 0 ? "0" : `${(value / 1000).toLocaleString()}k`}
            />
            <Tooltip 
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontFamily: 'Vazirmatn' }}
              labelStyle={{ color: '#64748b', marginBottom: '4px' }}
              formatter={(value: number) => [`${value.toLocaleString("fa-IR")} تومان`, "فروش"]}
            />
            <Line 
              type="monotone" 
              dataKey="total" 
              stroke="#2563eb" 
              strokeWidth={3}
              dot={{ r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }}
              activeDot={{ r: 6, fill: '#2563eb', stroke: '#fff', strokeWidth: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
