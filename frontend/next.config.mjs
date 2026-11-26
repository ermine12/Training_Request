/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  async redirects() {
    return [
      { source: '/my-requests/:path*', destination: '/myRequests/:path*', permanent: false },
      { source: '/forgot-password', destination: '/forgotPassword', permanent: false },
      { source: '/reset-password', destination: '/resetPassword', permanent: false },
      { source: '/verify-email', destination: '/verifyEmail', permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
