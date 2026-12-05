import type { Metadata } from "next";
import ShopsPageContent, { type ShopsInitialData } from "./ShopsPageContent";
import { jsonLdScript, buildItemListJsonLd, fetchPublicJson } from "@/lib/seo";
import type { PaginatedShopsResponse, ProductListItem, ProductsResponse } from "@/types/apiTypes";

export const metadata: Metadata = {
  title: "Mangalagiri Handloom Stores | Andhra Pradesh Weaving Shops",
  description:
    "Discover Mangalagiri handloom stores and Andhra Pradesh weaving shops offering handcrafted cotton sarees, heritage designs, and authentic local craftsmanship.",
  alternates: {
    canonical: "/shops",
  },
};

async function getShopsInitialData(): Promise<ShopsInitialData | undefined> {
  try {
    const shopsResponse = await fetchPublicJson<PaginatedShopsResponse>(
      "/api/shops?sort_by=newest&view_count=true&page=1&page_size=20",
    );
    const shops = shopsResponse.items || [];
    const productsEntries = await Promise.all(
      shops.map(async (shop) => {
        try {
          const payload = await fetchPublicJson<ProductsResponse>(
            `/api/products?shop_display_id=${encodeURIComponent(shop.display_id)}&page=1&page_size=20`,
          );
          return [shop.display_id, payload.data?.items || []] as const;
        } catch {
          return [shop.display_id, [] as ProductListItem[]] as const;
        }
      }),
    );

    const productsMap: Record<string, ProductListItem[]> = {};
    for (const [displayId, items] of productsEntries) {
      productsMap[displayId] = items;
    }

    return {
      shops,
      totalShops: shopsResponse.total_count || shops.length,
      productsMap,
    };
  } catch {
    return undefined;
  }
}

export default async function ShopsPage() {
  const initialData = await getShopsInitialData();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            buildItemListJsonLd({
              name: "Mangalagiri Handloom Stores",
              description: metadata.description || "Curated Mangalagiri handloom stores and Andhra Pradesh weaving shops for authentic cotton sarees.",
              url: "https://handloomstores.com/shops",
              itemCount: initialData?.totalShops ?? 0,
            })
          ),
        }}
      />
      <ShopsPageContent initialData={initialData} />
    </>
  );
}
