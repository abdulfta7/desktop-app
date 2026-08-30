/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  // output: 'export', // تم التعليق في وضع التطوير - يمكن تفعيله عند البناء للإنتاج
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // إعدادات Electron
  // assetPrefix: './', // تم التعليق بسبب مشاكل التوافق مع Next.js 14
};

module.exports = nextConfig;
