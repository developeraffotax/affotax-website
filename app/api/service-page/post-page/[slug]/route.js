
import { connectDB } from "@/lib/connectDB";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { revalidatePath } from "next/cache";
import { syncLandingFromServicePage } from "@/lib/landingPricingSync";







export async function DELETE(request, {params}) {

	try {

		console.log(params);
		
		const db = await connectDB();
		
        const res = await ServicePage.deleteOne({link: params.slug})

		console.log(res);

		revalidatePath('/services')
		revalidatePath(`/${params.slug}`);


		return new Response(JSON.stringify(res), {
			status: 201,
			headers: { "Content-Type": "application/json" },
		});


	} catch (error) {
        console.log(error)
        return new Response(JSON.stringify({message: 'Failed to delete Page'}), {
			status: 500,
			headers: { "Content-Type": "application/json" },
		});

    } 
}








export async function POST(request, {params}) {

	try {

		const servicePage = await request.json();
		const db = await connectDB();



		 
		if (servicePage?.link) {
		const trimmedLink = servicePage.link.trim().toLowerCase();

		servicePage.pageType = trimmedLink.startsWith("landing-")
			? "pricing_only"
			: "service";
		}
		


		const page = await ServicePage.updateOne({link: params.slug}, {$set : servicePage})


		console.log(page)
		revalidatePath('/services');

		if(servicePage.pageType === "service") {
			revalidatePath(`/${params.slug}`);

		}

		// "landing-<slug>" pages price a landing page: copy the prices back to its pricing UI
		const link = servicePage.link?.trim().toLowerCase() || params.slug;
		if (link.startsWith("landing-") && Array.isArray(servicePage.prices)) {
			const sync = await syncLandingFromServicePage(link, servicePage.prices);
			if (sync) revalidatePath(`/services/${sync.slug}`);
		}

		return new Response(JSON.stringify(page), {
			status: 201,
			headers: { "Content-Type": "application/json" },
		});
	} catch (error) {
        console.log(error)
        return new Response(JSON.stringify({message: 'Failed to add new Page'}), {
			status: 500,
			headers: { "Content-Type": "application/json" },
		});

    } 
}




