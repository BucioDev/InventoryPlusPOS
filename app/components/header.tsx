import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isLoggedIn } from "../actions";
import { Button } from "@/components/ui/button";
import { ArrowDownNarrowWide } from "lucide-react";
import LogoutForm from "./forms/logoutForm";
import Link from "next/link";


export default async function Header(){
const session = await isLoggedIn();

return (
    <div className="flex h-8 items-center justify-between">
        <p className="text-xl font-bold text-white tracking-tight">{session.firstName}</p>

        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant={"outline"}/>}>
                <ArrowDownNarrowWide size={24} className="text-white"/>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuGroup>
                <DropdownMenuLabel> Acciones </DropdownMenuLabel>
                <DropdownMenuSeparator/>
                <DropdownMenuItem> <Button variant={"link"}> <Link href={"/turno/terminar"}>Cerrar turno</Link></Button> </DropdownMenuItem>
                <DropdownMenuItem> <LogoutForm/> </DropdownMenuItem>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    </div>
)
}