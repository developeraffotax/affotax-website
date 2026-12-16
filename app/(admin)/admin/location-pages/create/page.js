import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const LocationPageEditor = dynamic(() => import("@/components/Admin/LocationPages/LocationPageEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

export default function CreateLocationPage() {
	return <LocationPageEditor />;
}
