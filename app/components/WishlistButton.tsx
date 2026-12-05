"use client";
import { Heart } from "lucide-react";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function WishlistButton({ productId, initialIsInWishlist }: { productId: number, initialIsInWishlist: boolean }) {
  const [isInWishlist, setIsInWishlist] = useState(initialIsInWishlist);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const router = useRouter();

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault(); // جلوگیری از کلیک روی لینک کارت
    if (!session) return router.push("/login");
    
    setLoading(true);
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId })
    });
    const data = await res.json();
    if (res.ok) setIsInWishlist(data.added);
    setLoading(false);
  };

  return (
    <button onClick={toggle} disabled={loading} className="p-1.5 bg-white/90 backdrop-blur-sm rounded-full shadow-sm z-20 hover:scale-110 transition-transform">
      <Heart size={18} className={isInWishlist ? "fill-red-500 text-red-500" : "text-slate-400"} />
    </button>
  );
}
