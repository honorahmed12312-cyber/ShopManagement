import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const disallowed = ['/admin', '/admin/', '/shop', '/shop/', '/suspended', '/api', '/api/'];
  const allowed = ['/', '/login', '/register', '/llms.txt', '/llms-full.txt'];

  return {
    rules: [
      {
        userAgent: '*',
        allow: allowed,
        disallow: disallowed,
      },
      {
        userAgent: 'Googlebot',
        allow: allowed,
        disallow: disallowed,
      },
      {
        userAgent: 'Bingbot',
        allow: allowed,
        disallow: disallowed,
      },
      // AI Search & Answer Engines (GEO / AEO / AIO)
      {
        userAgent: [
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'ClaudeBot',
          'anthropic-ai',
          'PerplexityBot',
          'Google-Extended',
          'Applebot-Extended',
        ],
        allow: allowed,
        disallow: disallowed,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
