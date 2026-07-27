import { MetadataRoute } from 'next';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import { defaultData } from '@/seed/defaultData';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://lifetimevipunlimited.com';

  let productEntries: MetadataRoute.Sitemap = [];

  try {
    const conn = await connectDB();
    if (conn) {
      const products = await Product.find({ visible: true });
      productEntries = (products || []).map((product) => ({
        url: `${baseUrl}/#${product.slug}`,
        lastModified: product.updatedAt || new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));
    } else {
      productEntries = defaultData.products.map((product) => ({
        url: `${baseUrl}/#${product.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));
    }
  } catch {
    productEntries = defaultData.products.map((product) => ({
      url: `${baseUrl}/#${product.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
  }

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/checkout`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    ...productEntries,
  ];
}
