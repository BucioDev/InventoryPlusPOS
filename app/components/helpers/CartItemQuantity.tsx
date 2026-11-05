
"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus } from "lucide-react";
import { updateCartItemQuantity } from "@/app/actions";

interface CartItemQuantityProps {
    cartItemId: string;
    quantity: number;
}

export default function CartItemQuantity({
    cartItemId,
    quantity,
}: CartItemQuantityProps) {
    const [value, setValue] = useState(String(quantity));
    const [isPending, startTransition] = useTransition();

    function updateQuantity(newQuantity: number) {
        if (!Number.isInteger(newQuantity) || newQuantity < 1) {
            return;
        }

        setValue(String(newQuantity));

        startTransition(async () => {
            await updateCartItemQuantity(cartItemId, newQuantity);
        });
    }

    function handleBlur() {
        const newQuantity = Number(value);

        if (!Number.isInteger(newQuantity) || newQuantity < 1) {
            setValue(String(quantity));
            return;
        }

        if (newQuantity !== quantity) {
            updateQuantity(newQuantity);
        }
    }

    return (
        <div className="flex items-center gap-1">
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={isPending || Number(value) <= 1}
                onClick={() => updateQuantity(Number(value) - 1)}
            >
                <Minus className="h-3 w-3" />
            </Button>

            <Input
                type="number"
                min={1}
                value={value}
                disabled={isPending}
                onChange={(event) => setValue(event.target.value)}
                onBlur={handleBlur}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.currentTarget.blur();
                    }
                }}
                className="h-7 w-12 px-1 text-center"
            />

            <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={isPending}
                onClick={() => updateQuantity(Number(value) + 1)}
            >
                <Plus className="h-3 w-3" />
            </Button>
        </div>
    );
}
