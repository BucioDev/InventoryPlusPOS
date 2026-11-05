
"use client";

import { useCallback, useEffect, useState, useActionState } from "react";
import { startTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Banknote, CreditCard } from "lucide-react";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { createOrder } from "@/app/actions";

export default function PaymentForm() {
    const [total, setTotal] = useState(0);
    const [received, setReceived] = useState("0.00");

    const [codigo, setCodigo] = useState("2132");
    const [descuento, setDescuento] = useState(0);
    const [nickname, setNickname] = useState("PUBLICO GENERAL");
    const [cliente, setCliente] = useState<string | null>(null);
    const [searchingCliente, setSearchingCliente] = useState(false);

    const [orderState, orderAction, pending] = useActionState(createOrder, undefined);

    const quickAmounts = [90, 100, 200, 500];

    const fetchTotal = useCallback(async () => {
        try {
            const res = await fetch("/api/getordertotal", { cache: "no-store" });

            if (!res.ok) throw new Error("No se pudo obtener el total");

            const data = await res.json();

            if (typeof data.total === "number") setTotal(data.total);
        } catch (err) {
            console.error("Error fetching Total", err);
        }
    }, []);

    useEffect(() => {
        fetchTotal();

        const interval = setInterval(fetchTotal, 2000);
        return () => clearInterval(interval);
    }, [fetchTotal]);

    useEffect(() => {
        const searchCliente = async () => {
            const searchCode = codigo.trim();

            if (!searchCode) {
                setCliente(null);
                setNickname("PUBLICO GENERAL");
                setDescuento(0);
                return;
            }

            try {
                setSearchingCliente(true);

                const res = await fetch(
                    `/api/clientebyphone?phone=${encodeURIComponent(searchCode)}`,
                    { cache: "no-store" }
                );

                if (!res.ok) throw new Error("No se pudo buscar el cliente");

                const data = await res.json();

                if (data.cliente) {
                    setCliente(data.cliente.id);
                    setNickname(data.cliente.nombre);
                    setDescuento(Number(data.cliente.descuento) || 0);
                } else {
                    setCliente(null);
                    setNickname("PUBLICO GENERAL");
                    setDescuento(0);
                }
            } catch (err) {
                console.error("Error buscando cliente:", err);
                setCliente(null);
                setNickname("PUBLICO GENERAL");
                setDescuento(0);
            } finally {
                setSearchingCliente(false);
            }
        };

        const timeout = setTimeout(searchCliente, 400);
        return () => clearTimeout(timeout);
    }, [codigo]);

    const receivedAmount = Number(received) || 0;
    const discountAmount = total * (descuento / 100);
    const discountedTotal = Math.max(0, total - discountAmount);
    const change = receivedAmount - discountedTotal;

    const handlePayment = (paymentmethod: "efectivo" | "tarjeta") => {
        const formData = new FormData();

        formData.set("paymentmethod", paymentmethod);
        formData.set("nickname", nickname);
        formData.set("clientID", cliente ?? "");
        formData.set("pay_received", received);
        formData.set("location", "");

        startTransition(() => {
            orderAction(formData);
        });
    };

    return (
        <div className="flex h-full min-h-[600px] w-full flex-col bg-white">
            <header className="flex h-12 shrink-0 items-center justify-between bg-green-600 px-4 text-white shadow-md">
                <Button type="button" variant="ghost" size="icon" className="text-white hover:bg-green-700">
                    <Link href="/">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                </Button>
            </header>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5 sm:p-8">
                <div className="flex flex-col items-center py-2">
                    <h1 className="text-4xl font-medium tracking-tight text-gray-900">
                        ${discountedTotal.toFixed(2)}
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">Cantidad total a pagar</p>

                    {descuento > 0 && (
                        <div className="mt-2 text-center">
                            <p className="text-sm text-green-700">
                                Descuento de cliente ({descuento}%)
                            </p>
                            <p className="text-xs text-gray-500">-${discountAmount.toFixed(2)}</p>
                        </div>
                    )}

                    {change > 0 && (
                        <div className="mt-3 text-center">
                            <p className="text-sm font-medium text-green-700">Cambio (efectivo)</p>
                            <p className="text-2xl font-semibold text-green-700">${change.toFixed(2)}</p>
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-3">
                    <div className="flex items-end gap-3">
                        <div className="min-w-0 flex-1">
                            <label className="mb-2 block text-xs font-semibold text-green-700">
                                Cantidad recibida
                            </label>

                            <div className="flex items-center gap-2 border-b border-gray-300 pb-2">
                                <Banknote className="h-5 w-5 shrink-0 text-gray-500" />

                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={received}
                                    onChange={(event) => setReceived(event.target.value)}
                                    placeholder="0.00"
                                    className="h-8 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {quickAmounts.map((amount) => (
                            <Button
                                key={amount}
                                type="button"
                                variant="outline"
                                onClick={() => setReceived(amount.toFixed(2))}
                                className="h-11 rounded-sm border-gray-200 bg-gray-50 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                            >
                                ${amount.toFixed(2)}
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="mt-2 flex flex-col gap-3">
                    <Button
                        type="button"
                        disabled={pending || receivedAmount <= 0}
                        onClick={() => handlePayment("efectivo")}
                        className="h-12 w-full justify-center gap-3 rounded-sm bg-green-600 text-sm font-medium text-white hover:bg-green-700"
                    >
                        <Banknote className="h-5 w-5" />
                        {pending ? "PROCESANDO..." : "COBRAR EN EFECTIVO"}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        disabled={pending || receivedAmount <= 0}
                        onClick={() => handlePayment("tarjeta")}
                        className="h-12 w-full justify-center gap-3 rounded-sm border-gray-200 bg-gray-50 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                        <CreditCard className="h-5 w-5" />
                        {pending ? "PROCESANDO..." : "POR TARJETA"}
                    </Button>
                </div>

                {orderState?.message && (
                    <p className="text-sm text-red-600">{orderState.message}</p>
                )}

                <div className="mt-5 flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                        <Label className="text-md">Numero de Telefono / Codigo del cliente</Label>

                        <Input
                            type="text"
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            placeholder="Ingrese telefono o codigo"
                            className="text-lg"
                        />

                        {searchingCliente && (
                            <p className="text-xs text-gray-500">Buscando cliente...</p>
                        )}

                        {cliente && descuento > 0 && (
                            <p className="text-xs text-green-700">
                                Cliente con descuento de {descuento}%
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label className="text-md">Nombre / Apodo del cliente</Label>

                        <Input
                            type="text"
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            className="text-lg"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
