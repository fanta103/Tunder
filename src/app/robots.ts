import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/', '/admin'],
        crawlDelay: 0,
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin'],
        crawlDelay: 1,
      },
    ],
    sitemap: 'https://thunder3d.vercel.app/sitemap.xml',
  };
}
