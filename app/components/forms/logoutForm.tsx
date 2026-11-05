
import { logout } from "@/app/actions";
import { Button } from "@/components/ui/button";



export default function LogoutForm() {
    return (
        <>
        <form action={logout} >
        <Button type="submit" variant="destructive" >
            Cerrar Session
        </Button>
        </form>

        
        </>
    )
}