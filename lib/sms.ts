export async function sendSms(phone: string, message: string) {
  const apiKey = process.env.KAVENEGAR_API_KEY;

  // اگر کلید API تنظیم نشده باشد، پیامک را فقط در کنسول چاپ می‌کند (حالت تست)
  if (!apiKey) {
    console.log("📱 [شبیه‌سازی پیامک] به:", phone, "| متن:", message);
    return { success: true, mocked: true };
  }

  try {
    // اتصال واقعی به کاوه‌نگار
    const url = `https://api.kavenegar.com/v1/${apiKey}/sms/send.json?receptor=${phone}&message=${encodeURIComponent(message)}`;
    const res = await fetch(url, { method: 'GET' });
    
    if (!res.ok) {
      console.error("SMS API Error:", await res.text());
      return { success: false };
    }
    return { success: true };
  } catch (error) {
    console.error("SMS Network Error:", error);
    return { success: false };
  }
}
