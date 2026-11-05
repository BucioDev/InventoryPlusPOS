import z, { number } from "zod"
export const loginSchema = z.object({
    username: z.string().min(1,"Ususario incorrecto"),
    password: z.string().min(1,"Contraseña incorrecta"),
})


export const customProductSchema = z.object({
    name: z.string("se require nombre de producto o servicio"),
    price: z.number("precio requerido"),
    quantity: z.number("cantidad requerida"),
})