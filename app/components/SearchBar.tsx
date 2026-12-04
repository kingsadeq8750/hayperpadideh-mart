"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export default function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (query) {
      params.set("q", query);
    } else {
      params.delete("q");
    }
    router.push(`/?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="relative w-full max-w-2xl mx-auto mb-6">
      <div className="relative flex items-center w-full h-12 rounded-2xl focus-within:shadow-lg bg-white overflow-hidden border border-slate-200 transition-shadow">
        <div className="grid place-items-center h-full w-12 text-slate-400">
          <Search size={20} />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی محصول (مثلاً سیب...)"
          className="peer h-full w-full outline-none text-sm text-slate-700 pr-2 bg-transparent"
        />
        <button type="submit" className="h-full px-5 bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors">
          جستجو
        </button>
      </div>
    </form>
  );
}
