import Image from "next/image";
import { isLoggedIn } from "../actions";
import { Cart } from "../lib/interfaces";
import { redis } from "../lib/redis";
import RemoveCartItemButton from "./RemoveCartItemButton";
import CartItemQuantity from "./helpers/CartItemQuantity";

export default async function ShoppingCart() {
    const session = await isLoggedIn();
    const cart: Cart | null = await redis.get(`cart-${session.userId}`);

    const total = cart?.items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    ) ?? 0;

    return (
        <div className="flex-1 overflow-y-auto p-3">
            {!cart || cart.items.length === 0 ? (
                <div className="py-8 text-center">
                    <h1 className="text-sm text-gray-500">Esta orden está vacía</h1>
                </div>
            ) : (
                <>
                    <div className="flex flex-col divide-y divide-[#E7E0D3]">
                        {cart.items.map((item) => (
                            <div key={item.cartItemId} className="flex items-center gap-3 py-3">
                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-gray-100">
                                    {item.ImageString ? (
                                        <Image
                                            src={item.ImageString}
                                            alt={item.name}
                                            fill
                                            sizes="48px"
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-xs text-gray-400">
                                            Sin imagen
                                        </div>
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="break-words text-sm font-medium text-gray-800">
                                        {item.name}
                                    </p>
                                    <p className="text-xs text-gray-700">
                                        ${Number(item.price).toFixed(2)} c/u
                                    </p>
                                </div>

                                <CartItemQuantity
                                    cartItemId={item.cartItemId}
                                    quantity={item.quantity}
                                />

                                <span className="w-20 shrink-0 text-right text-sm font-semibold text-gray-900">
                                    ${(Number(item.price) * item.quantity).toFixed(2)}
                                </span>

                                <RemoveCartItemButton cartItemId={item.cartItemId}/>
                                
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E7E0D3] pt-4">
                        <span className="text-base font-semibold text-gray-700">Total</span>
                        <span className="text-xl font-bold text-gray-900">
                            ${total.toFixed(2)}
                        </span>
                    </div>
                </>
            )}
        </div>
    );
}