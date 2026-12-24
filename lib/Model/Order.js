import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema({
	totalPrice: {
		type: String,
	},

	vat: {
		type: String,
	},

	totalPriceWithoutVat: {
		type: String,
	},


	orderNumber: {
		type: String
	},

	company_name: {
		type: String
	},

	// discount code used on the order and what it took off in total (already taken off the totals above)
	discountCode: {
		type: String,
	},

	discountAmount: {
		type: String,
	},

	items: {
		type: [
			{
				priceId: { type: String, },    // was used before to access price form direct server || security purpose

				pageTitle: { type: String, },


				priceTitle: { type: String, },
				price: {type: String},
				discount: { type: String },                 // taken off this item by the discount code



				pageId: { type: mongoose.Types.ObjectId },   // ServicePage _id the item was ordered from
				pageSlug: { type: String },                  // ServicePage slug, used to build the service page link


				addOns: [{ priceTitle: String, price: String, isChecked: {
					type: Boolean,
				} }],
			},
		],
	},

	payment_id: {
		type: String,
	},

	customer_id: {
		type: mongoose.Types.ObjectId,
		ref: "Customer",
	},

	payment_status: {
		type: String,
	},

	customer_name: {
		type: String,
	},

	customer_email: {
		type: String,
	},

	isRead : {
		type: Boolean,
		default: false
	}
	
	

}, {timestamps: true});

const Order = mongoose.models.Order || mongoose.model("Order", OrderSchema);

export default Order;







































// import mongoose from "mongoose";

// const OrderSchema = new mongoose.Schema({
// 	totalPrice: {
// 		type: Number,
// 	},

// 	orderNumber: {
// 		type: String
// 	},

// 	company_name: {
// 		type: String
// 	},

// 	items: {
// 		type: [
// 			{
// 				priceId: { type: String, },

// 				pageTitle: { type: String, },

// 				addOns: [{ priceTitle: String, price: String, isChecked: {
// 					type: Boolean,
// 				} }],
// 			},
// 		],
// 	},

// 	payment_id: {
// 		type: String,
// 	},

// 	customer_id: {
// 		type: mongoose.Types.ObjectId,
// 		ref: "Customer",
// 	},

// 	payment_status: {
// 		type: String,
// 	},

// });

// const Order = mongoose.models.Order || mongoose.model("Order", OrderSchema);

// export default Order;