"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

type ProductData = {
  name: string;
  value: number;
};

const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];

export default function AdminTopProducts({ data }: { data: ProductData[] }) {
  if (data.length === 0) {
    return <div className="text-center text-slate-500 py-10">داده‌ای برای نمایش وجود ندارد.</div>;
  }

  return (
    <div className="w-full h-[300px]" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontFamily: 'Vazirmatn' }}
            formatter={(value: any) => [`${value} عدد`, "فروش"]}
          />
          <Legend 
            layout="vertical" 
            verticalAlign="middle" 
            align="right"
            wrapperStyle={{ fontFamily: 'Vazirmatn', fontSize: '12px', paddingRight: '20px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
