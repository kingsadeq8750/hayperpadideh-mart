import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

// خط export const runtime حذف شد تا با cacheComponents تداخل نداشته باشد

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    
    if (!file) return NextResponse.json({ error: "فایلی یافت نشد" }, { status: 400 });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: "hayper-padideh", resource_type: "auto" }, 
        (error, result) => {
          if (error) {
            return reject(new Error(error.message || "Cloudinary Error"));
          }
          resolve(result);
        }
      ).end(buffer);
    });

    return NextResponse.json({ url: (result as any).secure_url }, { status: 200 });
  } catch (error: any) {
    console.error("API Upload Error:", error.message);
    return NextResponse.json({ error: error.message || "خطا در آپلود" }, { status: 500 });
  }
}
