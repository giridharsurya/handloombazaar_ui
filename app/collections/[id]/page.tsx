import { cache } from "react";
import type { Metadata } from "next";
import CollectionPageClient, { type CollectionPageInitialData } from "./CollectionPageClient";
import {
  buildEntityMetadata,
  fetchPublicJson,
  truncateText,
  jsonLdScript,
  buildCollectionJsonLd,
  buildBreadcrumbJsonLd,
  resolveSeoImageUrl,
} from "@/lib/seo";
import type { Collection, PaginatedCollectionsResponse, ProductFilterAttribute, ProductListItem, ProductsResponse } from "@/types/apiTypes";

const getServerCollection = cache(async (id: string): Promise<Collection | null> => {
  const collectionId = Number(id);
  if (!Number.isFinite(collectionId)) {
    return null;
  }

  try {
    let page = 1;
    let hasNext = true;

    while (hasNext && page <= 50) {
      const payload = await fetchPublicJson<PaginatedCollectionsResponse | Collection[]>(
        `/api/collections?kind=system&page=${page}&page_size=100`,
      );
      const items = Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];
      const found = items.find((item) => item.id === collectionId || item.display_id === id);
      if (found) return found;

      hasNext = !Array.isArray(payload) && Boolean(payload?.has_next);
      page += 1;
    }

    return null;
  } catch {
    return null;
  }
});

async function getCollectionInitialData(collection: Collection): Promise<CollectionPageInitialData> {
  const [productsResult, attributesResult] = await Promise.allSettled([
    fetchPublicJson<ProductsResponse>(
      `/api/collections/${collection.id}/products?page=1&page_size=20&mode=view&track_view=false&sort_by=newest`,
    ),
    fetchPublicJson<ProductFilterAttribute[]>("/api/products/filters/attributes"),
  ]);

  const productsPayload = productsResult.status === "fulfilled" ? productsResult.value : null;
  const pageData = productsPayload?.data || (productsPayload as any) || {};
  const products = (Array.isArray(pageData.items) ? pageData.items : []) as ProductListItem[];
  const totalProducts = Number(pageData.total_count ?? products.length) || 0;
  const filterAttributes = attributesResult.status === "fulfilled" && Array.isArray(attributesResult.value)
    ? attributesResult.value
    : [];

  return {
    collection,
    products,
    totalProducts,
    filterAttributes,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const collection = await getServerCollection(id);

  if (!collection) {
    return {
      title: "Mangalagiri Collection | Andhra Pradesh",
      description: "Explore authentic Mangalagiri collections and Andhra Pradesh handloom textile stories.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${collection.name} | Mangalagiri Handloom Collection`;
  const description = truncateText(
    collection.description || `Explore ${collection.name}, a curated Mangalagiri handloom collection celebrating Andhra Pradesh weaving heritage, cotton sarees, and handcrafted textile stories.`,
    180,
  );

  return buildEntityMetadata({
    title,
    description,
    path: `/collections/${encodeURIComponent(String(collection.id))}`,
    keywords: [
      collection.name,
      "Mangalagiri handloom collection",
      "Andhra Pradesh handloom sarees",
      "Mangalagiri cotton collection",
      "heritage saree collection",
    ],
  });
}

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const collection = await getServerCollection(id);

  if (!collection) {
    return <CollectionPageClient />;
  }

  const initialData = await getCollectionInitialData(collection);
  const collectionUrl = `https://handloomstores.com/collections/${encodeURIComponent(String(collection.id))}`;
  const firstProductImage = resolveSeoImageUrl(initialData.products[0]?.image_url);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            buildCollectionJsonLd({
              name: collection.name,
              description: collection.description,
              url: collectionUrl,
              image: firstProductImage,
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
              { name: "Collections", url: "https://handloomstores.com/collections" },
              { name: collection.name, url: collectionUrl },
            ])
          ),
        }}
      />
      <CollectionPageClient initialData={initialData} />
    </>
  );
}
