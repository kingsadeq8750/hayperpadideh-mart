
"use client";

import { useEffect } from "react";

export default function ProductViewTracker({
  productId,
}: {
  productId: number;
}) {
  useEffect(() => {
    if (!productId || productId <= 0) return;

    const controller = new AbortController();

    fetch("/api/track-view", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId }),
      signal: controller.signal,
      keepalive: true,
    }).catch(() => {});

    return () => controller.abort();
  }, [productId]);

  return null;
}
