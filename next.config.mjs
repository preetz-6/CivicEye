/** @type {import('next').NextConfig} */
const nextConfig = {
  // Required for @xenova/transformers to work in server-side
  serverExternalPackages: ['@xenova/transformers', 'onnxruntime-node'],
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
};

export default nextConfig;
