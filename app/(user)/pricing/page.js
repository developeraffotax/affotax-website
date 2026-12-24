import React from 'react'
import ChoosePackage from '@/components/Home/Subpages/ChoosePackage/ChoosePackage'
import EmailPhone from '@/components/Home/Subpages/EmailPhone'
import { connectDB } from '@/lib/connectDB';
import PricingPage from '@/lib/Model/PricingPage/PricingPage';
import TrustPilotReviews from '@/components/Home/Subpages/TrustPilotReviews';
import Homepage from '@/lib/Model/Homepage/Homepage';
import { publicDiscountBar } from '@/lib/discount';


export const metadata = {
	title: 'Pricing Page | Affotax',
	description: '',
   metadataBase: new URL('https://affotax.com'), alternates: { canonical: `/pricing`, },}


const PricingPageServer = async () => {


  const db = await connectDB();

		const pricingPage = await PricingPage.findOne();

  // These are the homepage's packages, so the homepage's discount code covers them too. The bar itself
  // is only shown on the homepage; here the prices drop once the visitor has applied the code.
  const homepage = await Homepage.findOne().select("discountBar").lean();


  return (
    <>
        <ChoosePackage pricingPage={JSON.stringify(pricingPage)} discount={publicDiscountBar(homepage?.discountBar)}/>
        <TrustPilotReviews />
        <EmailPhone />
    </>
  )
}

export default PricingPageServer