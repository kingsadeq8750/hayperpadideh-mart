
"use client";

import { useState } from "react";

interface ProductQRCodeProps {
  productId: number;
  size?: number;
}

export default function ProductQRCode({
  productId,
  size = 150,
}: ProductQRCodeProps) {
  const [hasError, setHasError] = useState(false);

  // اعتبارسنجی شناسه محصول
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return null;
  }

  // محدود کردن اندازه تصویر
  const safeSize = Number.isFinite(size)
    ? Math.min(500, Math.max(100, Math.floor(size)))
    : 150;

  // آدرس اصلی صفحه محصول
  const productUrl =
    `https://hayperpadideh-mart-new.vercel.app/products/${productId}`;

  // تولید QR Code
  const qrApiUrl =
    `https://api.qrserver.com/v1/create-qr-code/?size=${safeSize}x${safeSize}&data=${encodeURIComponent(productUrl)}`;

  if (hasError) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
        style={{ width: safeSize, height: safeSize }}
      >
        خطا در تولید QR Code
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <img
        src={qrApiUrl}
        alt={`QR Code محصول شماره ${productId}`}
        width={safeSize}
        height={safeSize}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
      />

      <span className="text-xs text-slate-500">
        کد محصول: {productId}
      </span>
    </div>
  );
}
