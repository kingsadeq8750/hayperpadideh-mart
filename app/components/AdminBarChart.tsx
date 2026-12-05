"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type ChartData = {
  date: string;
  total: number;
  count: number;
};

export default function AdminBarChart({ data }: { data: ChartData[] }) {
  return (
    <div className="w-full h-[300px]" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="date" 
            tick={{ fill: '#64748b', fontSize: 11 }} 
            axisLine={false} 
            tickLine={false} 
            dy={10}
            angle={-45}
            textAnchor="end"
          />
          <YAxis 
            tick={{ fill: '#64748b', fontSize: 12 }} 
            axisLine={false} 
            tickLine={false}
            tickFormatter={(value) => value === 0 ? "0" : `${(value / 1000).toLocaleString()}k`}
          />
          <Tooltip 
            cursor={{ fill: '#f1f5f9' }}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontFamily: 'Vazirmatn' }}
            formatter={(value: any, name: any) => {
              if (name === "total") return [`${Number(value).toLocaleString("fa-IR")} تومان`, "مبلغ فروش"];
              return [`${value} عدد`, "تعداد سفارش"];
            }}
          />
          <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
