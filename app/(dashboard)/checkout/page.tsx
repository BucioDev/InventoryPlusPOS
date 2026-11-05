

import { Button } from "@/components/ui/button";
import ShoppingCart from "../../components/shoppingCart";
import Link from "next/link";
import PaymentForm from "@/app/components/forms/PaymentForm";

export default function checkoutPage(){
    
    
    return (
        <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden">
            <aside className="flex w-2/5 flex-col bg-[#F8F5EC]">
                <header className="flex h-14 shrink-0 items-center border-b px-4 justify-between">
                    <h2 className="text-lg font-semibold">Ticket</h2>
                </header>
                <ShoppingCart />
            </aside>
            <PaymentForm />
        </div>
    )

}