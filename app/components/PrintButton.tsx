"use client";
import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button 
      onClick={() => window.print()}
      className="bg-slate-800 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-slate-900 transition-colors flex items-center gap-2 shadow-lg"
    >
      <Printer size={18} /> پرینت فاکتور
    </button>
  );
}
