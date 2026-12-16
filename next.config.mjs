/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: false,
    // the old step-by-step admin editors were replaced by one editor per page type
    async redirects() {
      return [
        {
          source: "/admin/landing-page/:step(create|hero-section|pricing-section|how-it-works-section|why-choose-us-section|faq-section)",
          destination: "/admin/landing-page/edit",
          permanent: false,
        },
        { source: "/admin/create-page/:step*", destination: "/admin/who-we-help/edit", permanent: false },
      ];
    },
    eslint: {
      ignoreDuringBuilds: true
    },
    images: {
        remotePatterns: [
          {
            protocol: 'https',
            hostname: 'buw4lzuktl6dhwoc.public.blob.vercel-storage.com',
            port: '',
          },
        ],
      },
};

export default nextConfig;
