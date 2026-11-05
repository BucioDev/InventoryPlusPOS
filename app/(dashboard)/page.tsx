import { Button } from "@/components/ui/button";
import ProductGrid from "../components/ProductGrid";
import ShoppingCart from "../components/shoppingCart";
import { emptyCart } from "../actions";
import Link from "next/link";



export default async function ProductsPage() {

    return (
        <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden">
            <ProductGrid  />
            <aside className="flex w-1/4 flex-col bg-[#F8F5EC]">
                <header className="flex h-14 shrink-0 items-center border-b px-4 justify-between">
                    <h2 className="text-lg font-semibold">Ticket</h2>
                    <Button onClick={emptyCart} variant={"destructive"}>Vaciar Orden </Button>
                </header>
                <ShoppingCart />
                <footer className="flex h-14 items-center justify-center">
                <Link 
                        href="/checkout" 
                        className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground h-10 w-8/10 text-lg font-medium transition-colors hover:bg-primary/90"
                    >
                        Cobrar
                    </Link>
                </footer>
            </aside>
        </div>
    );
}