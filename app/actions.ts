"use server"
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { SessionData, defaultSession, sessionOptions } from "./lib";
import { getIronSession } from "iron-session";
import { parseWithZod } from "@conform-to/zod/v4";
import { customProductSchema, loginSchema } from "./lib/zodSchemas";
import { prisma } from "./lib/prisma";
import { redirect } from "next/navigation";
import {} from "@upstash/redis"
import { redis } from "./lib/redis";
import { Cart } from "./lib/interfaces";
import { revalidatePath } from "next/cache";

/// =============== Helper Functions ======================

async function verifyPassword(password:string, hash:string){
    return await bcrypt.compare(password, hash);
}

export async function isLoggedIn(){
    const session = await getSesion();

    if (!session.isLoggenIn){
        session.isLoggenIn = defaultSession.isLoggenIn;
        redirect("/login");
    }
    return session;
}

export async function getSesion() {
    const cookieStore  = await cookies();

    const session = await getIronSession<SessionData>(cookieStore, sessionOptions)


    return session
}

export async function login(prevState: unknown, formData:FormData){

    const session = await getSesion();

    const submission = parseWithZod(formData,{
        schema:loginSchema
    });

    if(submission.status !== "success"){
        return submission.reply();
    }

    // check if user exists
    const user = await prisma.user.findFirst({
        where:{
            username:submission.value.username,
            isDeleted:false
        }
    })

    if(!user ){
        return submission.reply({
            formErrors:["Usuario o contraseña incorrectos"],
        });
    }

    const dummyHash = "$2a$12$9bbYvWc5LspT9BlWv9nUMOjT3CM4fRUTh/ZPQq7EwDbQ7qv5d32ZK"; // hash of "dummy"

    // Pick real hash if user exists, otherwise dummy
    const hashToCheck = user?.password ?? dummyHash;

    const verification = await verifyPassword(submission.value.password, hashToCheck);

    if(!verification ){
        return submission.reply({
            formErrors:["Usuario o contraseña incorrectos"],
        });
    }


    session.userId = user.id;
    session.userName = user.username;
    session.firstName = user.firstName;
    session.role = user.role;
    session.location = user.location || "",
    session.isLoggenIn = true;
    

    await session.save();

    redirect("/turno/inicio");
}

export async function logout() {
    const session = await getSesion();
    session.destroy();

    redirect("/login")
}

async function createLog(userId:string, action:string){
    await prisma.log.create({
        data:{
            userId:userId,
            action:action,
        },
    })
}

//================== shift Actions ===================

export async function openShift(formData:FormData) {
    const userId = formData.get("userId") as string;
    const currentTime = new Date();

    const shift = await prisma.shift.create({
        data:{
            userID:userId,
            startTime: currentTime
        }
    })

    if (!shift) {
        console.log("Could not start shitf");
    }

    const session = await getSesion();

    session.shiftOpen = true;
    session.activeShift= shift.id;

    await session.save();

    redirect("/")


}

export async function hasShiftOpen() {
    const session = await getSesion();

    const userId = session.userId as string;

    const shift = await getShiftbyUser(userId);

    if (shift){
        // check if the shift is longer that 15hr
        const startTime = new Date(shift.startTime);
        const currentTime = new Date();
        const diffInMs = currentTime.getTime() - startTime.getTime();
        const limitHrs = 15 * 60 * 60 * 1000;

        if (diffInMs >= limitHrs) {
            session.shiftOpen = true;
            session.activeShift= shift.id;

            await session.save();
            redirect("/turno/advertencia")
        } else {
            session.shiftOpen = true;
            session.activeShift= shift.id;

            await session.save();
            redirect("/")
        }
        }
    }

export async function closeShift() {
        const session = await getSesion();
        const shiftId = session.activeShift;
        const currentTime = new Date();
    
        await prisma.shift.update({
            where:{
                id:shiftId
            },
            data:{
                endTime:currentTime,
            }
        });
    
        session.activeShift = undefined;
        session.shiftOpen = false;
    
        await session.save();
    
        redirect("/turno/inicio")
    }

export async function getShiftbyUser(userId: string){
    
        const shift = await prisma.shift.findFirst({
            where:{
                userID:userId,
                endTime:null,
            },
            select:{
                id:true,
                userID:true,
                startTime:true,
                endTime:true,
            }
        })
    
        if (!shift){
            return null;
        }
    
        return shift;
    }

//=============================== Cart Actions =================================
export async function addItem(productId: string){
    const session = await isLoggedIn();

    if(!session.shiftOpen) {
        return redirect("/");
    }

    let cart: Cart | null = await redis.get(`cart-${session.userId}`);
    
    const selectedProduct = await prisma.product.findUnique({
        where:{
            id: productId
        },
        select:{
            id: true,
            name: true,
            sellprice: true,
            images:true,
        }
    })

    if(!selectedProduct) {
        throw new Error("no product with this id");
    }

    let myCart = {} as Cart;

    if(!cart || !cart.items){
        myCart = {
            userId: session.userId as string,
            items:[{
                cartItemId: crypto.randomUUID(),
                price:selectedProduct.sellprice,
                id:selectedProduct.id ,
                ImageString:selectedProduct.images[0],
                name:selectedProduct.name as string,
                quantity:1,

            }]
        }   
    } else {
        let itemFound = false;
        myCart.items = cart.items.map((item) => {
            if (item.id === productId) {
                itemFound = true;
                item.quantity += 1;
            }
            return item;
        });

        if(!itemFound){
            myCart.items.push({
                cartItemId: crypto.randomUUID(),
                id:selectedProduct.id,
                ImageString:selectedProduct.images[0],
                price:selectedProduct.sellprice,
                name:selectedProduct.name,
                quantity:1,
            })
        }
    }

    await redis.set(`cart-${session.userId}`, myCart)
}


export async function addCustomItem(prevState: unknown, formData: FormData) {
    const session = await isLoggedIn();

    const submission = parseWithZod(formData, {
        schema: customProductSchema
    });

    if (submission.status !== "success") {
        return submission.reply();
    }

    if (!session.shiftOpen) {
        return redirect("/");
    }

    let cart: Cart | null = await redis.get(`cart-${session.userId}`);

    let myCart: Cart;

    const newItem = {
        cartItemId: crypto.randomUUID(),
        id: "",
        price: submission.value.price,
        ImageString: "https://1emvbt6qd3.ufs.sh/f/rS1xgqWlI5poKnmle74ri6vQ4CIRsuyd2D7eY5TBbfVSwPZN",
        name: submission.value.name,
        quantity: submission.value.quantity,
    };

    if (!cart || !cart.items) {
        myCart = {
            userId: session.userId as string,
            items: [newItem]
        };
    } else {
        myCart = {
            ...cart,
            items: [...cart.items, newItem]
        };
    }

    await redis.set(`cart-${session.userId}`, myCart);
    revalidatePath("/");

    return submission.payload;
}


export async function emptyCart(){
    const session = await isLoggedIn();

    let myCart = {} as Cart;
    myCart.items = [];
    let cart: Cart | null = await redis.get(`cart-${session.userId}`);
    await redis.set(`cart-${session.userId}`, myCart);
    revalidatePath("/");
}

export async function removeItem(cartItemId:string){
    const session = await isLoggedIn();
    const cart: Cart | null = await redis.get(`cart-${session.userId}`);

    if (!cart) return;

    cart.items = cart.items.filter(item => item.cartItemId !== cartItemId);

    await redis.set(`cart-${session.userId}`, cart);
    revalidatePath("/");
}

export async function updateCartItemQuantity(cartItemId: string, quantity: number) {
    const session = await isLoggedIn();

    if (!session.shiftOpen) {
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        return;
    }

    const cart: Cart | null = await redis.get(`cart-${session.userId}`);

    if (!cart?.items) {
        return;
    }

    const itemFound = cart.items.some(
        (item) => item.cartItemId === cartItemId
    );

    if (!itemFound) {
        return;
    }

    const updatedCart: Cart = {
        ...cart,
        items: cart.items.map((item) =>
            item.cartItemId === cartItemId
                ? { ...item, quantity }
                : item
        ),
    };

    await redis.set(`cart-${session.userId}`, updatedCart);

    revalidatePath("/");
}


//======================= order Actions =========================================



export async function createOrder(prevState: unknown, formData: FormData) {
    const session = await getSesion();

    if (!session) {
        redirect("/");
    }

    // =====================================================
    // PAYMENT FORM DATA
    // =====================================================

    const nickname = String(formData.get("nickname") || "PUBLICO GENERAL");
    const paymentmethod = String(formData.get("paymentmethod") || "");
    const location = String(session.location);

    const submittedClienteID = String(formData.get("clientID") || "") || null;
    const payReceived = Math.max(0, Number(formData.get("pay_received")));

    if (!["efectivo", "tarjeta"].includes(paymentmethod)) {
        return {
            status: "error",
            message: "Método de pago inválido",
        };
    }

    // =====================================================
    // GET CART FROM REDIS
    // =====================================================

    const cart: Cart | null = await redis.get(`cart-${session.userId}`);

    if (!cart?.items?.length) {
        return {
            status: "error",
            message: "La orden está vacía",
        };
    }

    // =====================================================
    // GET CUSTOMER AND DISCOUNT
    // =====================================================

    let clienteID: string | null = null;
    let descuento = 0;

    if (submittedClienteID) {
        const cliente = await prisma.clientes.findFirst({
            where: {
                id: submittedClienteID,
                isDeleted: false,
            },
            select: {
                id: true,
                descuento: true,
            },
        });

        if (cliente) {
            clienteID = cliente.id;
            descuento = Number(cliente.descuento) || 0;
        }
    }

    if (descuento < 0 || descuento > 100) {
        return {
            status: "error",
            message: "Descuento inválido",
        };
    }

    // =====================================================
    // CONVERT REDIS CART TO ORDER ITEMS
    // =====================================================

    const items = cart.items.map((item) => ({
        productId: item.id || null,
        description: item.id ? null : item.name,
        quantity: item.quantity,
        priceAtSale: Number(item.price),
    }));

    // =====================================================
    // CALCULATIONS
    // =====================================================

    const total = items.reduce(
        (sum, item) => sum + item.quantity * item.priceAtSale,
        0
    );

    const realtotal = total * (1 - descuento / 100);

    // =====================================================
    // PAYMENT CALCULATIONS
    // =====================================================

    const received = Math.min(payReceived, realtotal);

    const remainingDebt = Math.max(
        0,
        realtotal - received
    );

    const change = paymentmethod === "efectivo"
        ? Math.max(0, payReceived - realtotal)
        : 0;

    const status = remainingDebt > 0
        ? "activo"
        : "completada";

    // =====================================================
    // FETCH REGISTERED PRODUCTS
    // =====================================================

    const productIds = items
        .map((item) => item.productId)
        .filter((id): id is string => id !== null);

    const products = await prisma.product.findMany({
        where: {
            id: {
                in: productIds,
            },
        },
        select: {
            id: true,
            buyprice: true,
            stock: true,
            name: true,
            alertammount: true,
        },
    });

    // =====================================================
    // STOCK VALIDATION
    // =====================================================

    const stockErrors: string[] = [];

    for (const item of items) {
        if (!item.productId) {
            continue;
        }

        const product = products.find(
            (p) => p.id === item.productId
        );

        if (!product) {
            stockErrors.push(
                `Producto ${item.productId} no encontrado.`
            );
            continue;
        }

        if (item.quantity > product.stock) {
            stockErrors.push(
                `Cantidad (${item.quantity}) excede stock (${product.stock}) para ${product.name}`
            );
        }
    }

    if (stockErrors.length > 0) {
        return {
            status: "error",
            message: stockErrors.join(" "),
        };
    }

    // =====================================================
    // INTERNAL COST
    // =====================================================

    const orderPrice = items.reduce((sum, item) => {
        if (!item.productId) {
            return sum;
        }

        const product = products.find(
            (p) => p.id === item.productId
        );

        const buyPrice = product?.buyprice || 0;

        return sum + item.quantity * buyPrice;
    }, 0);

    // =====================================================
    // CREATE ORDER
    // =====================================================

    const order = await prisma.order.create({
        data: {
            nickname,
            status,
            paymentmethod,
            location: location || null,

            debt: remainingDebt,
            pay_debt: received,
            pay_received: received,
            last_payment: received,
            change,

            descuento,
            clienteID,
            userID: session.userId as string,

            total,
            realTotal: realtotal,
            orderPrice,

            ...(status === "completada" && {
                sellDate: new Date(),
            }),

            items: {
                create: items.map((item) => ({
                    productId: item.productId,
                    description: item.description,
                    quantity: item.quantity,
                    priceAtSale: item.priceAtSale,
                })),
            },
        },
    });

    // =====================================================
    // STOCK UPDATE
    // =====================================================

    const updatedProducts = await Promise.all(
        items
            .filter((item) => item.productId !== null)
            .map((item) =>
                prisma.product.update({
                    where: {
                        id: item.productId!,
                    },
                    data: {
                        stock: {
                            decrement: item.quantity,
                        },
                    },
                    select: {
                        id: true,
                        stock: true,
                        alertammount: true,
                        name: true,
                    },
                })
            )
    );

    // =====================================================
    // LOW STOCK ALERT
    // =====================================================

    const lowStock = updatedProducts.filter(
        (p) => p.stock <= p.alertammount
    );

    if (lowStock.length > 0) {
        const productNames = lowStock
            .map((p) => p.name)
            .join(", ");

    }

    // =====================================================
    // LOG
    // =====================================================

    await createLog(
        session.userId as string,
        `Creo una Orden para ${nickname}`
    );

    // =====================================================
    // CLEAR REDIS CART
    // =====================================================

    await redis.del(`cart-${session.userId}`);

    // =====================================================
    // REDIRECT
    // =====================================================

    if (order.status === "completada") {
        redirect(
            `/print-receipt/${order.id}?action=created&entity=orden`
        );
    }

    redirect("/?action=created&entity=orden");
}


export async function getOrderData(orderId: string) {
    return await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        nickname: true,
        total: true,
        realTotal:true,
        status: true,
        paymentmethod: true,
        location: true,
        debt:true,
        pay_debt:true,
        last_payment:true,
        change:true,
        descuento:true,
        cliente:{
          select:{
              nombre:true,
              codigo:true,
          },
        },
        userID: true,
        sellDate: true,
        user: {
          select: {
            firstName: true,
          },
        },
        items: {
          select: {
          productId:true,
            quantity: true,
            description:true,
            priceAtSale: true,
            product: {
              select: {
                name: true,
                sellprice: true,
              },
            },
          },
        },
      },
    });
  }