import { cache } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ShopPageClient from "./ShopPageClient";
import {
  buildEntityMetadata,
  fetchPublicJson,
  truncateText,
  jsonLdScript,
  buildShopJsonLd,
  buildBreadcrumbJsonLd,
  resolveSeoImageUrl,
} from "@/lib/seo";
import type { AnnouncementBanner, ProductFilterAttribute, ProductListItem, ProductsResponse, ShopDetail, PaginatedCollectionsResponse } from "@/types/apiTypes";
import type { CollectionMemberItem, ShopCollectionItem, ShopDetailsInitialData } from "@/components/Shop/ShopDetailsPage";

type ShopPageData = ShopDetail & {
  shop_logo_url?: string;
  approved?: boolean;
  is_active?: boolean;
};

const getServerShop = cache(async (id: string): Promise<ShopPageData | null> => {
  try {
    return await fetchPublicJson<ShopPageData>(`/api/shops/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
});

async function fetchShopOverviewData(shopId: string): Promise<ShopDetailsInitialData> {
  const [shopCollections, systemCollections, announcements, filterAttributes] = await Promise.all([
    fetchPublicJson<PaginatedCollectionsResponse>(`/api/collections?kind=shop&shop_display_id=${encodeURIComponent(shopId)}&sort_by=newest&view_count=true&page=1&page_size=100`),
    fetchPublicJson<PaginatedCollectionsResponse>(`/api/collections?kind=system&shop_display_id=${encodeURIComponent(shopId)}&sort_by=newest&view_count=true&page=1&page_size=100`),
    fetchPublicJson<{ items?: AnnouncementBanner[] }>(`/api/announcements?shop_display_id=${encodeURIComponent(shopId)}`),
    fetchPublicJson<ProductFilterAttribute[]>("/api/products/filters/attributes"),
  ]);

  const collectionRows: Array<ShopCollectionItem & { source: "shop" | "system" }> = [
    ...(shopCollections.items || []).map((item) => ({ ...item, source: "shop" as const })),
    ...(systemCollections.items || []).map((item) => ({ ...item, source: "system" as const })),
  ];
  const collectionMembers: Record<string, CollectionMemberItem[]> = {};
  const collectionsWithProducts = await Promise.all(collectionRows.map(async (collectionItem) => {
    try {
      const pageData = await fetchPublicJson<ProductsResponse>(
        `/api/collections/${collectionItem.id}/products?page=1&page_size=20&shop_display_id=${encodeURIComponent(shopId)}&mode=view&track_view=false`,
      );
      const items = pageData.data?.items || [];
      const collectionKey = `${collectionItem.source}:${collectionItem.id}`;
      collectionMembers[collectionKey] = items.map((item) => ({
        ...item,
        id: `${collectionItem.source}-${collectionItem.id}-${item.display_id}`,
      }));
      return items.length > 0 ? collectionItem : null;
    } catch {
      // A collection that cannot be read should not prevent the shop page from rendering.
      return null;
    }
  }));

  const collections = collectionsWithProducts.filter((item): item is ShopCollectionItem => item !== null);

  return { collections, collectionMembers, announcements: announcements.items || [], filterAttributes };
}

async function fetchShopExtras(shopDisplayId: string): Promise<{ products: ProductListItem[]; initialData: ShopDetailsInitialData }> {
  const [productsResponse, initialData] = await Promise.all([
    fetchPublicJson<ProductsResponse>(
      `/api/products?page=1&page_size=20&shop_display_id=${encodeURIComponent(shopDisplayId)}`,
    ),
    fetchShopOverviewData(shopDisplayId),
  ]);

  return {
    products: productsResponse.data?.items || [],
    initialData,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const shop = await getServerShop(id);

  if (!shop) {
    return {
      title: "Mangalagiri Handloom Store | Andhra Pradesh",
      description: "Explore authentic Mangalagiri handloom stores and Andhra Pradesh weaving shops for handcrafted cotton sarees.",
      robots: { index: false, follow: false },
    };
  }

  const canonicalSlug = shop.shop_slug || id;
  const canonicalPath = `/shops/${encodeURIComponent(canonicalSlug)}`;
  const isPublicShop = Boolean(shop.approved && shop.is_active && shop.shop_slug);

  const title = `${shop.name} | Mangalagiri Handloom Store`;
  const description = truncateText(
    shop.description || `${shop.name} in ${shop.city || "Andhra Pradesh"} offers authentic Mangalagiri handloom sarees, cotton weaves, and heritage craftsmanship from local weaving traditions.`,
    180,
  );

  return buildEntityMetadata({
    title,
    description,
    path: canonicalPath,
    ogImage: resolveSeoImageUrl(shop.shop_logo_url),
    keywords: [
      shop.name,
      shop.city,
      shop.address,
      "Mangalagiri handloom store",
      "Andhra Pradesh weaving shop",
      "Mangalagiri cotton sarees",
      "handwoven sarees from Andhra Pradesh",
      shop.instagram_url,
      shop.website_url,
    ],
    robots: isPublicShop ? undefined : { index: false, follow: false },
  });
}

export default async function ShopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = await getServerShop(id);

  if (!shop || !shop.approved || !shop.is_active || !shop.shop_slug) {
    return <ShopPageClient />;
  }

  if (shop.shop_slug !== id) {
    redirect(`/shops/${encodeURIComponent(shop.shop_slug)}`);
  }

  let products: ProductListItem[] = [];
  let initialData: ShopDetailsInitialData | undefined;
  try {
    const extras = await fetchShopExtras(shop.display_id);
    products = extras.products;
    initialData = extras.initialData;
  } catch {
    // Render shop metadata and shell even if secondary overview fetches fail.
  }

  const shopUrl = `https://handloomstores.com/shops/${encodeURIComponent(shop.shop_slug)}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            buildShopJsonLd({
              name: shop.name,
              description: shop.description,
              url: shopUrl,
              city: shop.city,
              address: shop.address,
              telephone: shop.phone_number,
              sameAs: [shop.instagram_url, shop.facebook_url, shop.youtube_url, shop.website_url],
              image: shop.shop_logo_url,
            })
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            buildBreadcrumbJsonLd([
              { name: "Home", url: "https://handloomstores.com/" },
              { name: "Shops", url: "https://handloomstores.com/shops" },
              { name: shop.name, url: shopUrl },
            ])
          ),
        }}
      />
      <ShopPageClient initialShop={shop} initialProducts={products} initialData={initialData} />
    </>
  );
}
