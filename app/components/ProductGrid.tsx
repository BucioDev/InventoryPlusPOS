"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BRAND_OPTIONS } from "../constants/brand-options";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { addItem } from "../actions";
import { useRouter } from "next/navigation";
import AddCustomProductForm from "./AddCustomProductForm";

function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(handler);
    }, [value, delay]);

    return debouncedValue;
}

type Category = {
    id: string;
    name: string;
};

export default function ProductGrid() {
    const router = useRouter();
    const processingBarcode = useRef("");
    const [barcode, setBarcode] = useState("");
    const [name, setName] = useState("");
    const [location, setLocation] = useState("");
    const [compatibility, setCompatibility] = useState<string[]>([]);
    const [products, setProducts] = useState<any[]>([]);

    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCategory, setSelectedCategory] = useState("");

    const debouncedBarcode = useDebounce(barcode, 500);
    const debouncedName = useDebounce(name, 500);
    const debouncedLocation = useDebounce(location, 500);

    useEffect(() => {
        const fetchSession = async () => {
            try {
                const res = await fetch("/api/session", { cache: "no-store" });
                if (!res.ok) throw new Error("No se pudo obtener la sesión");

                const data = await res.json();
                if (data.location) setLocation(data.location);
            } catch (err) {
                console.error("Error fetching session:", err);
            }
        };

        fetchSession();
    }, []);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const params = new URLSearchParams();
    
                if (debouncedBarcode) params.append("barcode", debouncedBarcode);
                if (debouncedName) params.append("name", debouncedName);
                if (debouncedLocation) params.append("location", debouncedLocation);
                if (selectedCategory) params.append("categoryId", selectedCategory);
                compatibility.forEach(c => params.append("compatibility", c));
    
                const res = await fetch(`/api/productsearch?${params.toString()}`);
                if (!res.ok) throw new Error("No se pudieron obtener los productos");
    
                const data = await res.json();
                setProducts(data);
    
                const scannedBarcode = debouncedBarcode.trim();
    
                if (
                    scannedBarcode &&
                    processingBarcode.current !== scannedBarcode
                ) {
                    const exactProduct = data.find(
                        (product: any) => String(product.barcode).trim() === scannedBarcode
                    );
    
                    if (exactProduct) {
                        processingBarcode.current = scannedBarcode;
    
                        await addItem(exactProduct.id);
                        setBarcode("");
                        router.refresh();
    
                        processingBarcode.current = "";
                    }
                }
            } catch (err) {
                console.error("Error fetching products:", err);
                setProducts([]);
                processingBarcode.current = "";
            }
        };
    
        fetchProducts();
    }, [debouncedBarcode, debouncedName, debouncedLocation, compatibility, selectedCategory, router]);


    async function handleAddItem(productId: string) {
        await addItem(productId);
        router.refresh();
    }

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await fetch("/api/getcategorias");
                if (!res.ok) throw new Error("No se pudieron obtener las categorías");
    
                const data = await res.json();
                setCategories(data.categorias);
            } catch (err) {
                console.error("Error fetching categories:", err);
            }
        };
    
        fetchCategories();
    }, []);

    return (
        <section className="flex min-w-0 w-3/4 flex-col overflow-hidden border-r bg-[#E8F3E9]">
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 bg-green-600 px-5 text-white">
                <Input
                    className="text-white placeholder:text-white !focus-visible:border-blue-500 !focus-visible:ring-2 !focus-visible:ring-blue-500"
                    placeholder="Buscar por Código de barras"
                    value={barcode}
                    onChange={e => setBarcode(e.target.value)}
                />
                <Input
                    className="text-white placeholder:text-white !focus-visible:border-blue-500 !focus-visible:ring-2 !focus-visible:ring-blue-500"
                    placeholder="Buscar por Nombre del producto"
                    value={name}
                    onChange={e => setName(e.target.value)}
                />
                <select
                    value={selectedCategory}
                    onChange={e => setSelectedCategory(e.target.value)}
                    className="rounded border px-2 py-1 text-gray-900"
                >
                    <option value="">Todas las categorías</option>
                    {categories.map(category => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </select>
            </header>

            <div className="bg-green-600 pb-2 px-5 flex items-center">
            <select
                    value=""
                    onChange={e => {
                        const value = e.target.value;
                        if (value && !compatibility.includes(value)) {
                            setCompatibility(prev => [...prev, value]);
                        }
                    }}
                    className="rounded border px-2 py-1 text-gray-900 bg-green-600"
                >
                    <option value="">Selecciona una compatibilidad</option>
                    {BRAND_OPTIONS.map(option => (
                        <option key={option} value={option} disabled={compatibility.includes(option)}>
                            {option}
                        </option>
                    ))}
                </select>

            {compatibility.length > 0 && (
                <div className="flex flex-wrap gap-2 bg-green-600 px-5 pb-2 text-white">
                    {compatibility.map(c => (
                        <Button
                            key={c}
                            variant="secondary"
                            onClick={() => setCompatibility(prev => prev.filter(x => x !== c))}
                        >
                            {c} ✕
                        </Button>
                    ))}
                </div>
            )}
            </div>

            <div className="flex-1 overflow-y-auto p-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    {products.map((product, index) => (
                        <button
                            key={product.id}
                            onClick={() => handleAddItem(product.id)}
                            className="group relative aspect-square overflow-hidden rounded-md border bg-white"
                        >
                            {product.images?.[0] ? (
                                <Image
                                    src={product.images[0]}
                                    alt={product.name}
                                    fill
                                    loading={index === 0 ? "eager" : "lazy"}
                                    sizes="(max-width: 640px) 50vw, (max-width: 1280px) 25vw, 20vw"
                                    className="object-cover transition-transform group-hover:scale-105"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-sm text-gray-500">
                                    Sin Imagen
                                </div>
                            )}

                            <div className="absolute inset-x-0 bottom-0 bg-gray-800/70 p-2 text-white">
                                <p className="truncate text-sm font-medium">{product.name}</p>
                                <p className="text-xs">${Number(product.sellprice).toFixed(2)}</p>
                            </div>
                        </button>
                    ))}
                </div>

                {products.length === 0 && (
                    <p className="py-8 text-center text-sm text-gray-500">
                        No se encontraron productos.
                    </p>
                )}
            </div>
            <footer className="flex h-14 shrink-0 items-center justify-between gap-3 bg-gray-200 px-5 text-white" >
                <AddCustomProductForm/>
            </footer>
        </section>
    );
}