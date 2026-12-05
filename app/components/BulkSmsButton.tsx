"use client";

import { useState } from "react";
import { MessageSquare, Send } from "lucide-react";

export default function BulkSmsButton({ count, segmentName }: { count: number, segmentName: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = () => {
    setSending(true);
    setTimeout(() => {
      alert(`✅ پیامک با متن زیر به ${count} مشتریِ «${segmentName}» ارسال شد:\n\n${message}`);
      setIsOpen(false);
      setSending(false);
      setMessage("");
    }, 1500);
  };

  if (count === 0) return null;

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-purple-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-lg shadow-purple-200"
      >
        <MessageSquare size={16} />
        ارسال پیامک انبوه ({count} نفر)
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" dir="rtl">
            <h3 className="text-lg font-bold text-slate-800 mb-2">ارسال پیامک به {segmentName}</h3>
            <p className="text-sm text-slate-500 mb-4">این پیامک برای {count} نفر ارسال خواهد شد.</p>
            
            <textarea 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              placeholder="متن پیامک خود را بنویسید..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 mb-4 resize-none"
            />
            
            <div className="flex gap-2">
              <button 
                onClick={handleSend} 
                disabled={!message.trim() || sending}
                className="flex-grow bg-purple-600 text-white py-3 rounded-xl font-bold hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send size={18} />
                {sending ? "در حال ارسال..." : "ارسال پیامک"}
              </button>
              <button 
                onClick={() => setIsOpen(false)} 
                className="px-4 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
