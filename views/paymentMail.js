export const htmlEmail = `
<%_
	// base URL + host name used to build the service page links
	var base = String(locals.siteUrl || 'https://affotax.com').replace(/[/]+$/, '');
	var host = base.replace(/^https?:[/][/]/, '');

	// pageSlug examples: "/", "/services/employee-payroll-services", "p11d-form"
	var pageLink = function (slug) {
		if (!slug) return null;
		var path = String(slug).replace(/^[/]+/, '');
		return {
			url: base + '/' + path,
			label: host + (path ? '/' + path : '')
		};
	};
_%>
<!DOCTYPE html>
<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en">

<head>
	<title>Payment Confirmation | Affotax</title>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0"><!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch><o:AllowPNG/></o:OfficeDocumentSettings></xml><![endif]--><!--[if !mso]><!-->
	<link href="https://fonts.googleapis.com/css?family=Lato:400,700" rel="stylesheet" type="text/css"><!--<![endif]-->
	<style>
		* {
			box-sizing: border-box;
		}

		body {
			margin: 0;
			padding: 0;
		}

		a[x-apple-data-detectors] {
			color: inherit !important;
			text-decoration: inherit !important;
		}

		#MessageViewBody a {
			color: inherit;
			text-decoration: none;
		}

		p {
			line-height: inherit
		}

		@media (max-width:640px) {
			.container {
				width: 100% !important;
			}

			.px {
				padding-left: 20px !important;
				padding-right: 20px !important;
			}

			.item-price {
				white-space: nowrap;
			}
		}
	</style>
</head>

<body style="margin: 0; padding: 0; background-color: #f3f4f6; -webkit-text-size-adjust: none; text-size-adjust: none;">
	<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6;">
		<tr>
			<td align="center" style="padding: 24px 12px;">

				<table role="presentation" class="container" width="600" border="0" cellpadding="0" cellspacing="0" style="width: 600px; max-width: 100%; background-color: #ffffff; border: 1px solid #e5e7eb; border-top: 4px solid #ea580c; border-radius: 12px; font-family: 'Lato', Tahoma, Verdana, Segoe, sans-serif;">

					<!-- Logo -->
					<tr>
						<td class="px" style="padding: 24px 32px 8px 32px;">
							<a href="<%= base %>" target="_blank" style="outline: none;" tabindex="-1"><img src="https://7c5e7465b9.imgdist.com/pub/bfra/ktyuut6h/t7j/ubp/hs7/logo.png" width="160" alt="Affotax" title="Affotax" style="display: block; border: 0; height: auto; width: 160px; max-width: 100%;"></a>
						</td>
					</tr>

					<!-- Hero -->
					<tr>
						<td class="px" align="center" style="padding: 16px 32px 8px 32px;">
							<img src="https://d1oco4z2z1fhwp.cloudfront.net/templates/default/18/okok.gif" width="140" alt="Payment received" title="Payment received" style="display: block; border: 0; height: auto; width: 140px; max-width: 100%;">
							<h1 style="margin: 16px 0 8px 0; font-family: 'Lato', Tahoma, Verdana, Segoe, sans-serif; font-size: 24px; line-height: 30px; font-weight: 700; color: #111827; text-align: center;">Payment Received. Thanks!</h1>
							<p style="margin: 0; font-size: 15px; line-height: 24px; color: #6b7280; text-align: center;">We've successfully received your payment for order number <strong style="color: #111827;"><%= orderNo %></strong>.</p>
						</td>
					</tr>

					<!-- Order summary -->
					<tr>
						<td class="px" style="padding: 24px 32px 0 32px;">
							<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 10px; border-collapse: separate; border-spacing: 0;">
								<tr>
									<td style="padding: 12px 16px; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb; border-radius: 10px 0 0 0; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #6b7280;">Products</td>
									<td align="right" style="padding: 12px 16px; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb; border-radius: 0 10px 0 0; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #6b7280;">Price</td>
								</tr>

								<% orderData.items.forEach(function(el) { %>
								<% var link = pageLink(el.pageSlug); %>

								<tr>
									<td style="padding: 14px 16px; border-bottom: 1px solid #f1f5f9;">
										<div style="font-size: 15px; line-height: 22px; font-weight: 700; color: #111827;"><%= el.priceTitle %></div>
										<div style="font-size: 13px; line-height: 20px; color: #6b7280;"><%= el.pageTitle %></div>
										<% if (link) { %>
										<div style="padding-top: 4px; font-size: 12px; line-height: 18px;"><a href="<%= link.url %>" target="_blank" style="color: #ea580c; text-decoration: none; word-break: break-all;">View service page &rarr; <%= link.label %></a></div>
										<% } %>
									</td>
									<td class="item-price" align="right" valign="top" style="padding: 14px 16px; border-bottom: 1px solid #f1f5f9; font-size: 15px; font-weight: 700; color: #111827;"><%= el.price %></td>
								</tr>

								<% if(el.addOns){ %>
								<% el.addOns.forEach(function(addOn) { %>
								<tr>
									<td style="padding: 10px 16px 10px 28px; background-color: #f0fdfa; border-bottom: 1px solid #ccfbf1; font-size: 13px; line-height: 20px; color: #115e59;"><%= addOn.priceTitle %> | <%= el.pageTitle %> worth £<%= addOn.price %></td>
									<td align="right" style="padding: 10px 16px; background-color: #f0fdfa; border-bottom: 1px solid #ccfbf1; font-size: 12px; font-weight: 700; color: #115e59;">Add-On</td>
								</tr>
								<% }); %>
								<% } %>

								<% }); %>

								<% if (orderData.discountCode && Number(orderData.discountAmount) > 0) { %>
								<tr>
									<td style="padding: 12px 16px; background-color: #f0fdf4; border-bottom: 1px solid #dcfce7; font-size: 14px; line-height: 20px; font-weight: 700; color: #15803d;">Discount code <%= orderData.discountCode %></td>
									<td align="right" style="padding: 12px 16px; background-color: #f0fdf4; border-bottom: 1px solid #dcfce7; font-size: 15px; font-weight: 700; color: #15803d; white-space: nowrap;">-£<%= orderData.discountAmount %></td>
								</tr>
								<% } %>

								<tr>
									<td style="padding: 16px; background-color: #fff7ed; border-radius: 0 0 0 10px; font-size: 16px; font-weight: 700; color: #111827;">Total Price</td>
									<td align="right" style="padding: 16px; background-color: #fff7ed; border-radius: 0 0 10px 0; font-size: 18px; font-weight: 700; color: #ea580c;">£<%= orderData.totalPrice %></td>
								</tr>
							</table>
						</td>
					</tr>

					<!-- Contact -->
					<tr>
						<td class="px" style="padding: 28px 32px 8px 32px;">
							<p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #111827;">Contact Us</p>
							<p style="margin: 0 0 2px 0; font-size: 14px; line-height: 22px;"><a href="tel:+442081446811" style="color: #374151; text-decoration: none; font-weight: 700;">+44 20 8144 6811</a></p>
							<p style="margin: 0 0 2px 0; font-size: 14px; line-height: 22px;"><a href="mailto:info@affotax.com" style="color: #374151; text-decoration: none; font-weight: 700;">info@affotax.com</a></p>
							<p style="margin: 0; font-size: 14px; line-height: 22px;"><a href="<%= base %>" target="_blank" style="color: #ea580c; text-decoration: none; font-weight: 700;"><%= host %></a></p>
						</td>
					</tr>

					<!-- Footer -->
					<tr>
						<td class="px" style="padding: 20px 32px 28px 32px;">
							<div style="border-top: 1px solid #e5e7eb; padding-top: 16px; font-size: 12px; line-height: 18px; color: #9ca3af;">&copy; <%= new Date().getFullYear() %> Affotax Ltd &middot; <a href="<%= base %>" target="_blank" style="color: #9ca3af; text-decoration: none;"><%= host %></a></div>
						</td>
					</tr>

				</table>

			</td>
		</tr>
	</table>
</body>

</html>
`





























































export const htmlEmailForAffotax = `
<%_
	// base URL + host name used to build the service page links
	var base = String(locals.siteUrl || 'https://affotax.com').replace(/[/]+$/, '');
	var host = base.replace(/^https?:[/][/]/, '');

	// pageSlug examples: "/", "/services/employee-payroll-services", "p11d-form"
	var pageLink = function (slug) {
		if (!slug) return null;
		var path = String(slug).replace(/^[/]+/, '');
		return {
			url: base + '/' + path,
			label: host + (path ? '/' + path : '')
		};
	};

	// empty values show a dash instead of a blank cell
	var val = function (v) { return v ? v : '—'; };
_%>
<!DOCTYPE html>
<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en">

<head>
	<title>Payment Received | Affotax</title>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0"><!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch><o:AllowPNG/></o:OfficeDocumentSettings></xml><![endif]--><!--[if !mso]><!-->
	<link href="https://fonts.googleapis.com/css?family=Lato:400,700" rel="stylesheet" type="text/css"><!--<![endif]-->
	<style>
		* {
			box-sizing: border-box;
		}

		body {
			margin: 0;
			padding: 0;
		}

		a[x-apple-data-detectors] {
			color: inherit !important;
			text-decoration: inherit !important;
		}

		#MessageViewBody a {
			color: inherit;
			text-decoration: none;
		}

		p {
			line-height: inherit
		}

		@media (max-width:640px) {
			.container {
				width: 100% !important;
			}

			.px {
				padding-left: 20px !important;
				padding-right: 20px !important;
			}

			.item-price {
				white-space: nowrap;
			}
		}
	</style>
</head>

<body style="margin: 0; padding: 0; background-color: #f3f4f6; -webkit-text-size-adjust: none; text-size-adjust: none;">
	<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6;">
		<tr>
			<td align="center" style="padding: 24px 12px;">

				<table role="presentation" class="container" width="600" border="0" cellpadding="0" cellspacing="0" style="width: 600px; max-width: 100%; background-color: #ffffff; border: 1px solid #e5e7eb; border-top: 4px solid #ea580c; border-radius: 12px; font-family: 'Lato', Tahoma, Verdana, Segoe, sans-serif;">

					<!-- Logo -->
					<tr>
						<td class="px" style="padding: 24px 32px 8px 32px;">
							<a href="<%= base %>" target="_blank" style="outline: none;" tabindex="-1"><img src="https://7c5e7465b9.imgdist.com/pub/bfra/ktyuut6h/t7j/ubp/hs7/logo.png" width="160" alt="Affotax" title="Affotax" style="display: block; border: 0; height: auto; width: 160px; max-width: 100%;"></a>
						</td>
					</tr>

					<!-- Intro -->
					<tr>
						<td class="px" style="padding: 16px 32px 8px 32px;">
							<div style="padding: 16px 18px; background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; font-size: 15px; line-height: 24px; color: #374151;">
								This is to confirm that we have successfully received payment from <strong style="color: #111827;"><%= customerData.name %></strong> for their recent order number <strong style="color: #111827;"><%= orderNo %></strong>
							</div>
						</td>
					</tr>

					<!-- Customer data -->
					<tr>
						<td class="px" style="padding: 16px 32px 0 32px;">
							<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 10px; border-collapse: separate; border-spacing: 0;">
								<tr>
									<td colspan="2" style="padding: 12px 16px; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb; border-radius: 10px 10px 0 0; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #6b7280;">Customer Data</td>
								</tr>
								<tr>
									<td width="35%" style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #6b7280;">Name</td>
									<td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; font-weight: 700; color: #111827;"><%= val(customerData.name) %></td>
								</tr>
								<tr>
									<td width="35%" style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #6b7280;">Company</td>
									<td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; font-weight: 700; color: #111827;"><%= val(customerData.company) %></td>
								</tr>
								<tr>
									<td width="35%" style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #6b7280;">Email</td>
									<td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; font-weight: 700; color: #111827; word-break: break-all;"><%= val(customerData.email) %></td>
								</tr>
								<tr>
									<td width="35%" style="padding: 12px 16px; font-size: 14px; color: #6b7280;">Phone</td>
									<td style="padding: 12px 16px; font-size: 14px; font-weight: 700; color: #111827;"><%= val(customerData.phone) %></td>
								</tr>
							</table>
						</td>
					</tr>

					<!-- Order details -->
					<tr>
						<td class="px" style="padding: 16px 32px 0 32px;">
							<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 10px; border-collapse: separate; border-spacing: 0;">
								<tr>
									<td style="padding: 12px 16px; background-color: #374151; border-radius: 10px 0 0 0; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #f9fafb;">Order Details</td>
									<td align="right" style="padding: 12px 16px; background-color: #374151; border-radius: 0 10px 0 0; font-size: 13px; font-weight: 700; color: #f9fafb;"><%= orderNo %></td>
								</tr>
								<tr>
									<td style="padding: 10px 16px; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #6b7280;">Products</td>
									<td align="right" style="padding: 10px 16px; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #6b7280;">Price</td>
								</tr>

								<% orderData.items.forEach(function(el) { %>
								<% var link = pageLink(el.pageSlug); %>

								<tr>
									<td style="padding: 14px 16px; border-bottom: 1px solid #f1f5f9;">
										<div style="font-size: 15px; line-height: 22px; font-weight: 700; color: #111827;"><%= el.priceTitle %></div>
										<div style="font-size: 13px; line-height: 20px; color: #6b7280;"><%= el.pageTitle %></div>
										<% if (link) { %>
										<div style="padding-top: 4px; font-size: 12px; line-height: 18px;"><a href="<%= link.url %>" target="_blank" style="color: #ea580c; text-decoration: none; word-break: break-all;">Ordered from &rarr; <%= link.label %></a></div>
										<% } %>
									</td>
									<td class="item-price" align="right" valign="top" style="padding: 14px 16px; border-bottom: 1px solid #f1f5f9; font-size: 15px; font-weight: 700; color: #111827;"><%= el.price %></td>
								</tr>

								<% if(el.addOns){ %>
								<% el.addOns.forEach(function(addOn) { %>
								<tr>
									<td style="padding: 10px 16px 10px 28px; background-color: #f0fdfa; border-bottom: 1px solid #ccfbf1; font-size: 13px; line-height: 20px; color: #115e59;"><%= addOn.priceTitle %> | <%= el.pageTitle %> worth £<%= addOn.price %></td>
									<td align="right" style="padding: 10px 16px; background-color: #f0fdfa; border-bottom: 1px solid #ccfbf1; font-size: 12px; font-weight: 700; color: #115e59;">Add-On</td>
								</tr>
								<% }); %>
								<% } %>

								<% }); %>

								<% if (orderData.discountCode && Number(orderData.discountAmount) > 0) { %>
								<tr>
									<td style="padding: 12px 16px; background-color: #f0fdf4; border-bottom: 1px solid #dcfce7; font-size: 14px; line-height: 20px; font-weight: 700; color: #15803d;">Discount code <%= orderData.discountCode %></td>
									<td align="right" style="padding: 12px 16px; background-color: #f0fdf4; border-bottom: 1px solid #dcfce7; font-size: 15px; font-weight: 700; color: #15803d; white-space: nowrap;">-£<%= orderData.discountAmount %></td>
								</tr>
								<% } %>

								<tr>
									<td style="padding: 16px; background-color: #fff7ed; border-radius: 0 0 0 10px; font-size: 16px; font-weight: 700; color: #111827;">Total Price</td>
									<td align="right" style="padding: 16px; background-color: #fff7ed; border-radius: 0 0 10px 0; font-size: 18px; font-weight: 700; color: #ea580c;">£<%= orderData.totalPrice %></td>
								</tr>
							</table>
						</td>
					</tr>

					<!-- Payment details -->
					<tr>
						<td class="px" style="padding: 16px 32px 0 32px;">
							<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 10px; border-collapse: separate; border-spacing: 0;">
								<tr>
									<td colspan="2" style="padding: 12px 16px; background-color: #f9fafb; border-bottom: 1px solid #e5e7eb; border-radius: 10px 10px 0 0; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #6b7280;">Payment Details</td>
								</tr>
								<tr>
									<td width="35%" style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #6b7280;">Amount</td>
									<td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; font-weight: 700; color: #111827;">£<%= orderData.totalPrice %></td>
								</tr>
								<tr>
									<td width="35%" style="padding: 12px 16px; font-size: 14px; color: #6b7280;">Date</td>
									<td style="padding: 12px 16px; font-size: 14px; font-weight: 700; color: #111827;"><%= new Date().toUTCString() %></td>
								</tr>
							</table>
						</td>
					</tr>

					<!-- Footer -->
					<tr>
						<td class="px" style="padding: 24px 32px 28px 32px;">
							<div style="border-top: 1px solid #e5e7eb; padding-top: 16px; font-size: 12px; line-height: 18px; color: #9ca3af;">&copy; <%= new Date().getFullYear() %> Affotax Ltd &middot; <a href="<%= base %>" target="_blank" style="color: #9ca3af; text-decoration: none;"><%= host %></a></div>
						</td>
					</tr>

				</table>

			</td>
		</tr>
	</table>
</body>

</html>
`