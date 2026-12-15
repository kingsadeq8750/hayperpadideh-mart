
"use client";

import { useEffect } from "react";

export default function ProductViewTracker({
  productId,
}: {
  productId: number;
}) {
  useEffect(() => {
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return;
    }

    fetch("/api/track-view", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId }),
      keepalive: true,
    })
      .then(async (response) => {
        if (!response.ok) {
          console.error(
            "ثبت بازدید ناموفق بود:",
            response.status,
            await response.text()
          );
          return;
        }

        console.log("بازدید محصول ثبت شد:", productId);
      })
      .catch((error) => {
        console.error("خطای رهگیری بازدید:", error);
      });
  }, [productId]);

  return null;
}
