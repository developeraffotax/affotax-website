import { noIndexSlugs } from "@/data/constants";
import { connectDB } from "@/lib/connectDB";
import Blog from "@/lib/Model/Blog";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import LocationPage from "@/lib/Model/LocationPage/LocationPage";


export const revalidate = 12 * 60 * 60;


export default async function sitemap() {
	const locationUrls = [
		//also adding the static who-we-help sitemap here
		"https://affotax.com/sole-traders",
		"https://affotax.com/limited-companies",
		"https://affotax.com/partnerships",
		"https://affotax.com/limited-liability-partnerships",
		"https://affotax.com/contractor-accountants",
		"https://affotax.com/small-business-accountants",
		"https://affotax.com/xero-accountants",
		"https://affotax.com/ecommerce-accountants",
		"https://affotax.com/property-accountants",
		"https://affotax.com/freelance-accountants",
		"https://affotax.com/accountants-near-me",
		"https://affotax.com/cheap-accountants",
		

		"https://affotax.com/blog",
	];

	// Sitemap of static who-we-help pages
	const mappedLocationUrls = locationUrls.map((el) => {
		return {
			url: el,
			lastModified: "2024-07-04T11:28:15.949Z",
			changeFrequency: "monthly",
			priority: 0.5,
		};
	});

	// Connecting to db
	const db = await connectDB();

	// Sitemap of Location Pages (stored in the DB, edited from /admin/location-pages)
	const locationPages = await LocationPage.find({ disabled: { $ne: true } })
		.select("slug updatedAt")
		.lean();
	const locationSitemap = locationPages.map((el) => ({
		url: `https://affotax.com/location/${el.slug}`,
		lastModified: el.updatedAt || new Date(),
		changeFrequency: "monthly",
		priority: 0.5,
	}));

	// Sitemap of Blogs Pages
	 const blogsData = await Blog.find({});
	 const blogsSitemap = blogsData
	 .filter((blog) => {
		 if (blog.slug) {
			 return blog;
		 }
	 })
	 .map((el) => {
		 return {
			 url: `https://affotax.com/blog/${el.slug}`,
			 lastModified: new Date(),
			 changeFrequency: "monthly",
			 priority: 0.7,
		 };
	 });





	
	 // Sitemap of Service Pages
	const servicesData = await ServicePage.find({});
	const mappedArr = servicesData
		.filter((page) => {
			if (page.link && !noIndexSlugs.has(page.link)) {
				return page;
			}
		})
		.map((el) => {
			return {
				url: `https://affotax.com/${el.link}`,
				lastModified: new Date(),
				changeFrequency: "monthly",
				priority: 0.7,
			};
		});




	

	const sitemapArr = [
		{
			url: "https://affotax.com",
			lastModified: "2024-06-04T11:28:15.949Z",
			changeFrequency: "monthly",
			priority: 1,
		},
		{
			url: "https://affotax.com/pricing",
			lastModified: "2024-07-04T11:28:15.949Z",
			changeFrequency: "monthly",
			priority: 0.8,
		},
		{
			url: "https://affotax.com/services",
			lastModified: "2024-07-04T11:28:15.949Z",
			changeFrequency: "monthly",
			priority: 0.8,
		},
		{
			url: "https://affotax.com/about-us",
			lastModified: "2024-07-04T11:28:15.949Z",
			changeFrequency: "monthly",
			priority: 0.8,
		},
		{
			url: "https://affotax.com/contact-us",
			lastModified: "2024-07-04T11:28:15.949Z",
			changeFrequency: "monthly",
			priority: 0.8,
		},

		...mappedLocationUrls,
		...locationSitemap,
		...mappedArr,
		...blogsSitemap
	];

	return sitemapArr;
}
