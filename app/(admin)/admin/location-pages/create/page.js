import dynamic from "next/dynamic";

const LocationPageEditor = dynamic(() => import("@/components/Admin/LocationPages/LocationPageEditor"), { ssr: false });

export default function CreateLocationPage() {
	return <LocationPageEditor />;
}
