export type Cart = {
    userId: string;
    items:Array<{
        cartItemId: string;
        id?:string;
        name:string;
        price:number;
        quantity:number;
        ImageString: string;
    }>
}