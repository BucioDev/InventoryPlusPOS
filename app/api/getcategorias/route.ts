import { prisma } from "@/app/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request){

    try {
        const categorias = await prisma.category.findMany({
            select: {
                id:true,
                name:true,
            },
        });
        return NextResponse.json({categorias});
    } catch (err) {
        console.error("Error Fetching Categorias: ", err);

        return NextResponse.json(
            { error: "Failed to fetch Categorias" },
            { status: 500 }
        );
    }
}