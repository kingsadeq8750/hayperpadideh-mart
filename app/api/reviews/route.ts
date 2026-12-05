import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "لطفا وارد شوید" }, { status: 401 });

  const { productId, rating, comment } = await req.json();

  await prisma.review.create({
    data: { rating: Number(rating), comment, userId: session.user.id, productId: Number(productId) }
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
