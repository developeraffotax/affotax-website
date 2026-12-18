import { noIndexSlugs } from "@/data/constants";
import { connectDB } from "@/lib/connectDB";
import Blog from "@/lib/Model/Blog";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import LocationPage from "@/lib/Model/LocationPage/LocationPage";
import Page from "@/lib/Model/Page/Page";


export const revalidate = 12 * 60 * 60;


export default async function sitemap() {
	const locationUrls = [
		"https://affotax.com/blog",
	];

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

	// Sitemap of Who We Help Pages (stored in the DB, edited from /admin/view-pages)
	const whoWeHelpPages = await Page.find({ disabled: { $ne: true } })
		.select("slug updatedAt")
		.lean();
	const whoWeHelpSitemap = whoWeHelpPages
		.filter((el) => el.slug && !noIndexSlugs.has(el.slug))
		.map((el) => ({
			url: `https://affotax.com/${el.slug}`,
			lastModified: el.updatedAt || new Date(),
			changeFrequency: "monthly",
			priority: 0.5,
		}));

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
		...whoWeHelpSitemap,
		...locationSitemap,
		...mappedArr,
		...blogsSitemap
	];

	return sitemapArr;
}
