import { isLoggedIn } from "@/app/actions";
import { Cart } from "@/app/lib/interfaces";
import { redis } from "@/app/lib/redis";
import { NextResponse } from "next/server";



export async function GET() {
    const session = await isLoggedIn();
    const cart:Cart | null = await redis.get(`cart-${session.userId}`);

    const total = cart?.items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity, 0 ) ?? 0;

        return NextResponse.json({total});
}