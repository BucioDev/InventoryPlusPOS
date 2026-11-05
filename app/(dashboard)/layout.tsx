import { ReactNode } from "react";
import Header from "../components/header";



export default function DashboardLayout({children}:{children:ReactNode}) {
    return (
        <>
        <div className="top-0 bg-white border-b border-gray-100 shadow-sm">
            <div className="mx-auto px-4 sm:px-6 lg:pg-8 bg-gray-800">
                <Header/>
            </div>
        </div>
        <main className="">{children}</main>
        </> 
    )
}