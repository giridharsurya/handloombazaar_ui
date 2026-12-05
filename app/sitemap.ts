import type { MetadataRoute } from "next";
import { getApiBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

const baseUrl = "https://handloomstores.com";
const MAX_PRODUCT_SITEMAP_PAGES = 500;
const MAX_SHOP_SITEMAP_PAGES = 100;
const MAX_COLLECTION_SITEMAP_PAGES = 50;

function parseLastModified(value?: string | null): Date {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function getSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const apiBaseUrl = getApiBaseUrl();
  const publicEntries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/sarees`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/featured`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/shops`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/collections`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
  ];

  try {
    const [shopsResponse, collectionsResponse, productsResponse] = await Promise.all([
      fetch(`${apiBaseUrl}/api/shops?page=1&page_size=100`, { cache: "no-store" }),
      fetch(`${apiBaseUrl}/api/collections?kind=system&page=1&page_size=100`, { cache: "no-store" }),
      fetch(`${apiBaseUrl}/api/products?page=1&page_size=100`, { cache: "no-store" }),
    ]);

    if (shopsResponse.ok) {
      const firstPage = await shopsResponse.json();
      const shopPages = [firstPage];
      let hasNextShopPage = Boolean(firstPage?.has_next);

      for (let page = 2; hasNextShopPage && page <= MAX_SHOP_SITEMAP_PAGES; page += 1) {
        const pageResponse = await fetch(`${apiBaseUrl}/api/shops?page=${page}&page_size=100`, { cache: "no-store" });
        if (!pageResponse.ok) break;
        const nextPage = await pageResponse.json();
        shopPages.push(nextPage);
        hasNextShopPage = Boolean(nextPage?.has_next);
      }

      const seenShopSlugs = new Set<string>();
      shopPages.forEach((shops) => {
        const items = Array.isArray(shops?.items) ? shops.items : Array.isArray(shops) ? shops : [];
        items.forEach((shop: any) => {
          const shopSlug = shop?.shop_slug;
          if (shopSlug && !seenShopSlugs.has(shopSlug)) {
            seenShopSlugs.add(shopSlug);
            publicEntries.push({
              url: `${baseUrl}/shops/${encodeURIComponent(shopSlug)}`,
              lastModified: parseLastModified(shop?.updated_at ?? shop?.created_at),
              changeFrequency: "weekly",
              priority: 0.7,
            });
          }
        });
      });
    }

    if (collectionsResponse.ok) {
      const firstCollectionsPage = await collectionsResponse.json();
      const collectionPages = [firstCollectionsPage];
      let hasNextCollectionPage = Boolean(firstCollectionsPage?.has_next);

      for (let page = 2; hasNextCollectionPage && page <= MAX_COLLECTION_SITEMAP_PAGES; page += 1) {
        const pageResponse = await fetch(`${apiBaseUrl}/api/collections?kind=system&page=${page}&page_size=100`, { cache: "no-store" });
        if (!pageResponse.ok) break;
        const nextPage = await pageResponse.json();
        collectionPages.push(nextPage);
        hasNextCollectionPage = Boolean(nextPage?.has_next);
      }

      const seenCollectionIds = new Set<string>();
      collectionPages.forEach((collections) => {
        const items = Array.isArray(collections?.items) ? collections.items : Array.isArray(collections) ? collections : [];
        items.forEach((collection: any) => {
          if (collection?.id !== undefined) {
            const idStr = String(collection.id);
            if (!seenCollectionIds.has(idStr)) {
              seenCollectionIds.add(idStr);
              publicEntries.push({
                url: `${baseUrl}/collections/${encodeURIComponent(idStr)}`,
                lastModified: parseLastModified(collection?.updated_at ?? collection?.created_at),
                changeFrequency: "weekly",
                priority: 0.6,
              });
            }
          }
        });
      });
    }

    if (productsResponse.ok) {
      const firstProductsPage = await productsResponse.json();
      const productPages = [firstProductsPage];
      let hasNextProductPage = Boolean(firstProductsPage?.data?.has_next ?? firstProductsPage?.has_next);

      for (let page = 2; hasNextProductPage && page <= MAX_PRODUCT_SITEMAP_PAGES; page += 1) {
        const pageResponse = await fetch(`${apiBaseUrl}/api/products?page=${page}&page_size=100`, { cache: "no-store" });
        if (!pageResponse.ok) break;
        const nextPage = await pageResponse.json();
        productPages.push(nextPage);
        hasNextProductPage = Boolean(nextPage?.data?.has_next ?? nextPage?.has_next);
      }

      const seenProductIds = new Set<string>();
      productPages.forEach((products) => {
        const items = Array.isArray(products?.data?.items)
          ? products.data.items
          : Array.isArray(products?.items)
            ? products.items
            : [];
        items.forEach((product: any) => {
          const displayId = product?.display_id;
          if (displayId && !seenProductIds.has(displayId)) {
            seenProductIds.add(displayId);
            publicEntries.push({
              url: `${baseUrl}/sarees/${encodeURIComponent(displayId)}`,
              lastModified: parseLastModified(product?.updated_at ?? product?.created_at),
              changeFrequency: "weekly",
              priority: 0.8,
            });
          }
        });
      });
    }
  } catch {
    // ignore sitemap fetch failures; static public routes remain indexed
  }

  return publicEntries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getSitemapEntries();
}
