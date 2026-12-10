"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Send } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

export default function AdminTicketChatPage() {
  const { id } = useParams();
  const router = useRouter();
  const [ticket, setTicket] = useState<any>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch(`/api/tickets`).then(res => res.json()).then(data => {
      const t = data.find((t: any) => t.id === Number(id));
      if (t) setTicket(t);
    });
  }, [id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/tickets/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    if (res.ok) {
      setMessage("");
      toast.success("پاسخ ارسال شد");
      // رفرش کردن اطلاعات تیکت
      const data = await fetch(`/api/tickets`).then(r => r.json());
      setTicket(data.find((t: any) => t.id === Number(id)));
    }
  };

  if (!ticket) return <div className="p-10 text-center">در حال بارگذاری...</div>;

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/tickets" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-800">{ticket.subject}</h1>
          <p className="text-xs text-slate-500">کاربر: {ticket.user.name} ({ticket.user.email})</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 h-[60vh] flex flex-col">
        <div className="flex-grow overflow-y-auto space-y-4 p-2">
          {ticket.replies.map((r: any) => {
            const isAdmin = r.senderId !== ticket.userId;
            return (
              <div key={r.id} className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}>
                <div className={`p-3 rounded-2xl max-w-[80%] text-sm ${isAdmin ? "bg-blue-600 text-white rounded-tl-none" : "bg-slate-100 text-slate-800 rounded-tr-none"}`}>
                  {r.message}
                </div>
                <span className="text-[10px] text-slate-400 mt-1">{isAdmin ? "شما (مدیر)" : ticket.user.name}</span>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSend} className="mt-4 flex gap-2 border-t pt-4">
          <input required type="text" placeholder="پاسخ خود را بنویسید..." value={message} onChange={e => setMessage(e.target.value)} className="flex-1 bg-slate-50 border p-3 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
          <button type="submit" className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition-colors">
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}