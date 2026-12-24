

import { connectDB } from "@/lib/connectDB";
import ChoosePackage from "./Subpages/ChoosePackage/ChoosePackage";
import EmailPhone from "./Subpages/EmailPhone";
import HomeTop from "./Subpages/HomeTop";
import HowItWorks from "./Subpages/HowItWorks";
import Reviews from "./Subpages/Reviews";
import ServicesTo from "./Subpages/ServicesTo";
import WhyUs from "./Subpages/WhyUs";
import PricingPage from "@/lib/Model/PricingPage/PricingPage";
import Homepage from "@/lib/Model/Homepage/Homepage";
import TrustpilotWidget from "./TrustpilotWidget";
import TrustPilotReviews from "./Subpages/TrustPilotReviews";
import DiscountBar from "@/components/DiscountBar/DiscountBar";
import { publicDiscountBar } from "@/lib/discount";


 

export default async function Home() {

  const db = await connectDB();

	const pricingPage = await PricingPage.findOne();

  const homepage = await Homepage.findOne();

  // the homepage's discount bar, when it has one that is switched on
  const discount = publicDiscountBar(homepage?.discountBar);


  return (
    <main className="w-full  flex flex-col items-center justify-between   max-lg:p-0">
        <DiscountBar discount={discount} />
        <HomeTop HeroSection={JSON.stringify(homepage?.HeroSection)}  googleReviewsCount={JSON.stringify(homepage?.googleReviewsCount ?? 0)} />
         <ChoosePackage pricingPage={JSON.stringify(pricingPage)} discount={discount}/>
        <TrustpilotWidget />
         <HowItWorks HowItWorksSection={JSON.stringify(homepage?.HowItWorksSection)}/>
        <WhyUs WhyChooseUsSection={JSON.stringify(homepage?.WhyChooseUsSection)} CTASection={JSON.stringify(homepage?.CTASection)}/>
        <ServicesTo LinksSection={JSON.stringify(homepage?.LinksSection)}/>
        <TrustPilotReviews />
        <EmailPhone />
    </main>
  );
}




