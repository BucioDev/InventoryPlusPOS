import {  isLoggedIn } from "@/app/actions";
import LogoutForm from "@/app/components/forms/logoutForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";



export default async function AdvertenciTurnoPage() {
    const session = await isLoggedIn();
    const id = session.userId
    return (
        <div className="h-[80vh] w-full flex items-center justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle>Se detectado un turno de mas de 15hr por favor cierra turno, y abre uno nuevo</CardTitle>
                    <CardDescription></CardDescription>
                </CardHeader>
                <CardContent className="w-full flex justify-between">
                    <LogoutForm/>
                    <Button>
                        <Link href="/turno/terminar">Cerrar turno</Link>
                    </Button>
                    </CardContent>
            </Card>
        </div>
    )
}