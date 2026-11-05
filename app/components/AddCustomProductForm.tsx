"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionState, startTransition, useState, useEffect } from "react";
import { addCustomItem } from "../actions";
import { useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v4";
import { customProductSchema } from "../lib/zodSchemas";

export default function AddCustomProductForm() {
    const [open, setOpen] = useState(false);
    const [lastResult, action, pending] = useActionState(addCustomItem, undefined);

    const [form, fields] = useForm({
        lastResult,
        onValidate({ formData }) {
            return parseWithZod(formData, { schema: customProductSchema });
        },
        shouldValidate: "onBlur",
        shouldRevalidate: "onInput",
    });

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
    
        const formData = new FormData(event.currentTarget);
    
        const validation = parseWithZod(formData, {
            schema: customProductSchema,
        });
    
        if (validation.status !== "success") {
            form.onSubmit(event);
            return;
        }
    
        startTransition(() => {
            action(formData);
        });
    
        setOpen(false);
    }

    useEffect(() => {
        if (lastResult?.status === "success") {
            setOpen(false);
        }
    }, [lastResult]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={
                <Button variant="default">Agregar Producto o Servicio no registrado</Button>
            }/>

            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Agregar la informacion del Producto o Servicio no registrado en sistema</DialogTitle>
                </DialogHeader>

                <form id={form.id} onSubmit={handleSubmit}>
                    <div className="flex flex-col gap-6 mt-4">
                        <div className="flex flex-col gap-3">
                            <Label>Nombre / Descripcion del producto o servicio</Label>
                            <Input type="text" name={fields.name.name} id={fields.name.id}/>
                            <p className="text-sm text-red-500">{fields.name.errors}</p>
                        </div>

                        <div className="flex flex-col gap-3">
                            <Label>Precio del producto o servicio</Label>
                            <Input type="number" name={fields.price.name} id={fields.price.id}/>
                            <p className="text-sm text-red-500">{fields.price.errors}</p>
                        </div>

                        <div className="flex flex-col gap-3">
                            <Label>Cantidad de productos o servicios</Label>
                            <Input type="number" name={fields.quantity.name} id={fields.quantity.id}/>
                            <p className="text-sm text-red-500">{fields.quantity.errors}</p>
                        </div>
                    </div>

                    <DialogFooter className="flex justify-between mt-5">
                        <DialogClose render={
                            <Button type="button" variant="secondary">
                                Cerrar
                            </Button>
                        }/>
                        <Button type="submit" disabled={pending}>
                            {pending ? "Agregando..." : "Agregar Producto o Servicio a Orden"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}