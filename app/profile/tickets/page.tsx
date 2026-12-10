"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquare, Plus } from "lucide-react";
import toast from "react-hot-toast";

export default function CustomerTicketsPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [activeTicket, setActiveTicket] = useState<any | null>(null);
  const [replyMsg, setReplyMsg] = useState("");

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    const res = await fetch("/api/tickets");
    const data = await res.json();
    setTickets(data);
    setLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, message }),
    });
    if (res.ok) {
      toast.success("تیکت ثبت شد");
      setSubject("");
      setMessage("");
      fetchTickets();
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    const res = await fetch(`/api/tickets/${activeTicket.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: replyMsg }),
    });
    if (res.ok) {
      setReplyMsg("");
      fetchTickets();
      const updated = await fetch("/api/tickets").then(r => r.json());
      setActiveTicket(updated.find((t: any) => t.id === activeTicket.id));
    }
  };

  if (loading) return <div className="p-10 text-center">در حال بارگذاری...</div>;

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/profile" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-black text-slate-800">پشتیبانی</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* فرم ایجاد تیکت */}
        <div className="md:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Plus size={18} /> تیکت جدید</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <input required type="text" placeholder="موضوع" value={subject} onChange={e => setSubject(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-sm" />
            <textarea required rows={4} placeholder="متن پیام..." value={message} onChange={e => setMessage(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-sm resize-none" />
            <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-xl text-sm font-bold">ارسال</button>
          </form>
        </div>

        {/* لیست تیکت‌ها و چت */}
        <div className="md:col-span-2 space-y-4">
          {tickets.length === 0 ? (
            <div className="bg-white p-10 text-center rounded-2xl border border-slate-100 text-slate-500">هیچ تیکتی ندارید.</div>
          ) : (
            tickets.map(t => (
              <div key={t.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-50" onClick={() => setActiveTicket(activeTicket?.id === t.id ? null : t)}>
                  <div className="flex items-center gap-3">
                    <MessageSquare size={18} className="text-blue-500" />
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">{t.subject}</h3>
                      <span className="text-[10px] text-slate-400">{new Date(t.createdAt).toLocaleDateString("fa-IR")}</span>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${t.status === "باز" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>{t.status}</span>
                </div>

                {activeTicket?.id === t.id && (
                  <div className="border-t border-slate-100 p-4 bg-slate-50/50">
                    <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                      {t.replies.map((r: any) => {
                        const isMe = r.senderId === t.userId;
                        return (
                          <div key={r.id} className={`flex flex-col ${isMe ? "items-start" : "items-end"}`}>
                            <div className={`p-2 rounded-xl max-w-[80%] text-sm ${isMe ? "bg-white border text-slate-700 rounded-tr-none" : "bg-blue-600 text-white rounded-tl-none"}`}>
                              {r.message}
                            </div>
                            <span className="text-[9px] text-slate-400 mt-1">{isMe ? "شما" : "پشتیبانی"}</span>
                          </div>
                        );
                      })}
                    </div>
                    <form onSubmit={handleReply} className="flex gap-2">
                      <input required type="text" placeholder="پاسخ شما..." value={replyMsg} onChange={e => setReplyMsg(e.target.value)} className="flex-1 border p-2 rounded-xl text-sm" />
                      <button type="submit" className="bg-slate-800 text-white px-4 rounded-xl text-sm">ارسال</button>
                    </form>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}