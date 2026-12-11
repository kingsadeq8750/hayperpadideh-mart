import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ points: 0 });
    
    const user = await prisma.user.findUnique({ 
      where: { id: session.user.id },
      select: { points: true }
    });
    
    return NextResponse.json({ points: user?.points || 0 });
  } catch (error) {
    return NextResponse.json({ points: 0 }, { status: 500 });
  }
}
