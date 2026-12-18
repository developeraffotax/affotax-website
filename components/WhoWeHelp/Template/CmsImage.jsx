import Image from "next/image";

// next/image can only optimise images from this site and from the hosts allowed in
// next.config.mjs (images.remotePatterns). Any other URL an admin pastes is served as it is.
const CAN_OPTIMISE = /^(\/(?!\/)|https:\/\/buw4lzuktl6dhwoc\.public\.blob\.vercel-storage\.com\/)/;

/**
 * An image stored on a who-we-help page: { url, alt, width, height }.
 * With a known size it renders like the original static imports (the size reserves its space);
 * without one it fills the width of its container.
 */
export default function CmsImage({ image, alt = "", className, sizes, priority = false }) {
	if (!image?.url) return null;

	const hasSize = image.width > 0 && image.height > 0;
	const optimise = CAN_OPTIMISE.test(image.url) && !/\.svg(\?|$)/i.test(image.url);

	return (
		<Image
			className={className}
			src={image.url}
			alt={image.alt || alt}
			width={hasSize ? image.width : 0}
			height={hasSize ? image.height : 0}
			sizes={sizes}
			style={hasSize ? undefined : { width: "100%", height: "auto" }}
			unoptimized={!optimise}
			priority={priority}
		/>
	);
}
