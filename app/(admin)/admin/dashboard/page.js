'use client'
import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
 

const DashboardComponent = dynamic(
    () => {
        return import("@/components/Admin/Dashboard/Dashboard");
    },
    { ssr: false, loading: () => <AdminSkeleton variant="dashboard" /> }
);



export default function DashboardPage() {

    


    return <DashboardComponent />
}