import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "لطفا وارد شوید" }, { status: 401 });

  const { productId } = await req.json();
  const existing = await prisma.wishlist.findUnique({
    where: { userId_productId: { userId: session.user.id, productId: Number(productId) } }
  });

  if (existing) {
    await prisma.wishlist.delete({ where: { id: existing.id } });
    return NextResponse.json({ added: false });
  } else {
    await prisma.wishlist.create({ data: { userId: session.user.id, productId: Number(productId) } });
    return NextResponse.json({ added: true });
  }
}
