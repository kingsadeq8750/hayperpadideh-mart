type KavenegarResponse = {
  return?: {
    status?: number;
    message?: string;
  };
  entries?: unknown[];
};

export async function sendSms(
  phone: string,
  message: string
) {
  const apiKey = process.env.KAVENEGAR_API_KEY;

  if (
    typeof phone !== "string" ||
    !/^\+?[0-9]{8,15}$/.test(phone) ||
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 2000
  ) {
    return { success: false };
  }

  // حالت آزمایشی بدون افشای شماره و متن پیام
  if (!apiKey) {
    console.warn("SMS MOCK MODE: API key is not configured");
    return { success: true, mocked: true };
  }

  try {
    const url = `https://api.kavenegar.com/v1/${encodeURIComponent(
      apiKey
    )}/sms/send.json`;

    const body = new URLSearchParams({
      receptor: phone,
      message,
    });

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: body.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      console.error("SMS API HTTP ERROR:", response.status);
      return { success: false };
    }

    const data =
      (await response.json()) as KavenegarResponse;

    if (data?.return?.status !== 200) {
      console.error(
        "SMS PROVIDER REJECTED REQUEST:",
        data?.return?.status
      );

      return { success: false };
    }

    return { success: true };
  } catch (error) {
    console.error(
      "SMS NETWORK ERROR:",
      error instanceof Error ? error.name : "Unknown error"
    );

    return { success: false };
  }
}