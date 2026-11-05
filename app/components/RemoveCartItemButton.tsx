"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { removeItem } from "../actions";

export default function RemoveCartItemButton({ cartItemId }: { cartItemId: string }) {
    const router = useRouter();

    async function handleRemove() {
        await removeItem(cartItemId);
        router.refresh();
    }

    return (
        <button
            type="button"
            onClick={handleRemove}
            aria-label="Eliminar producto"
            title="Eliminar producto"
            className="shrink-0 rounded-md p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
        >
            <Trash2 size={17} />
        </button>
    );
}