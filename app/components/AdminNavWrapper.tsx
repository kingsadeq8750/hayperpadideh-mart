"use client";

import dynamic from "next/dynamic";

const AdminBottomNav = dynamic(() => import("./AdminBottomNav"), {
  ssr: false,
  loading: () => <div className="h-16 bg-slate-900 fixed bottom-0 w-full z-50"></div>
});

export default function AdminNavWrapper() {
  return <AdminBottomNav />;
}
