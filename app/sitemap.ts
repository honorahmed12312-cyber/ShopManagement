import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    {
      url: absoluteUrl('/'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
      alternates: {
        languages: {
          'en-PK': absoluteUrl('/'),
          'ur-PK': absoluteUrl('/'),
        },
      },
    },
    {
      url: absoluteUrl('/login'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: {
        languages: {
          'en-PK': absoluteUrl('/login'),
          'ur-PK': absoluteUrl('/login'),
        },
      },
    },
    {
      url: absoluteUrl('/register'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: {
        languages: {
          'en-PK': absoluteUrl('/register'),
          'ur-PK': absoluteUrl('/register'),
        },
      },
    },
  ];
}
