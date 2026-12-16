"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Alert, message } from "antd";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import PricingTiersEditor, { pricingToEditor, pricingToPayload } from "@/components/Admin/shared/PricingTiersEditor";

// Edits the three-package table on /pricing (also shown on the homepage)
export default function PricingPageEditor() {
	const { doc, set, load, dirty } = useEditorDoc(null);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState("");

	useEffect(() => {
		axios
			.get("/api/admin/pricing-page")
			.then(({ data }) => load({ pricing: pricingToEditor(data) }))
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load the pricing page"));
	}, [load]);

	if (loadError) return <Alert type="error" showIcon message={loadError} />;
	if (!doc) return <AdminSkeleton variant="editor" />;

	const save = async () => {
		setSaving(true);
		try {
			const { data } = await axios.put("/api/admin/pricing-page", pricingToPayload(doc.pricing));
			load({ pricing: pricingToEditor(data.page) });
			message.success(data.checkoutSynced ? "Pricing saved. Checkout prices were updated too." : "Pricing saved.");
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save the pricing page", 6);
		} finally {
			setSaving(false);
		}
	};

	return (
		<EditorShell title="Pricing page" subtitle="/pricing and the pricing table on the homepage" viewHref="/pricing" saving={saving} dirty={dirty} onSave={save}>
			<EditorSection id="pricing" title="Packages" description="Three packages with a Buy button each">
				<PricingTiersEditor
					pricing={doc.pricing}
					set={set}
					notice={{
						message: "Prices here are what customers pay",
						description: "When you save, each package's name, price, description and ticked features are copied to the checkout prices automatically.",
					}}
				/>
			</EditorSection>
		</EditorShell>
	);
}
