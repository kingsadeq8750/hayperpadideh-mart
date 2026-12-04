import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });
    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    console.error("REGISTER ERROR:", error); // چاپ خطای اصلی در ترمینال
    return NextResponse.json({ error: error.message || "خطا در ثبت‌نام" }, { status: 500 });
  }
}
