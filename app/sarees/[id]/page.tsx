import { cache } from "react";
import type { Metadata } from "next";
import SareeDetailsPageClient from "./SareeDetailsPageClient";
import {
  buildEntityMetadata,
  fetchPublicJson,
  truncateText,
  buildKeywordSet,
  jsonLdScript,
  buildProductJsonLd,
  buildBreadcrumbJsonLd,
  resolveSeoImageUrl,
} from "@/lib/seo";
import type { Product } from "@/types";

type ServerProductPayload = {
  product: Product;
};

const getServerProduct = cache(async (id: string): Promise<Product | null> => {
  try {
    const payload = await fetchPublicJson<ServerProductPayload>(`/api/products/${encodeURIComponent(id)}`);
    return payload?.product ?? null;
  } catch {
    return null;
  }
});

function getProductImages(product: Product): string[] {
  const candidates = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : product.image_url
      ? [product.image_url]
      : [];
  return candidates
    .map((url) => resolveSeoImageUrl(url))
    .filter((url): url is string => Boolean(url));
}

function findAttributeValue(product: Product, names: string[]): string | undefined {
  const normalizedNames = new Set(names.map((n) => n.toLowerCase()));
  const match = (product.attributes || []).find((attr) =>
    normalizedNames.has(String(attr?.name || "").trim().toLowerCase())
  );
  const value = String(match?.value || match?.option_value || "").trim();
  return value || undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await getServerProduct(id);

  if (!product) {
    return {
      title: "Mangalagiri Handloom Saree | Andhra Pradesh",
      description: "Browse authentic Mangalagiri handloom sarees and Andhra Pradesh cotton weaves from trusted local weaving stores.",
      robots: { index: false, follow: false },
    };
  }

  const attributeTerms = (product.attributes || []).map(
    (attribute) => `${attribute.name || ""} ${attribute.value || attribute.option_value || ""}`
  );
  const keywords = buildKeywordSet([
    product.name,
    product.description,
    product.shop?.name,
    ...attributeTerms,
    "handloom saree",
    "artisan textile",
    "handwoven product",
  ]);

  const title = `${product.name} | Mangalagiri Handloom Saree`;
  const description = truncateText(
    product.description ||
      `${product.name} by ${product.shop?.name || "Handloom Stores"} is a handcrafted Mangalagiri handloom saree from Andhra Pradesh with timeless cotton weaving heritage.`,
    180,
  );
  const resolvedImages = getProductImages(product);

  return buildEntityMetadata({
    title,
    description,
    path: `/sarees/${encodeURIComponent(id)}`,
    ogImage: resolvedImages[0],
    keywords: [
      ...keywords,
      "Mangalagiri handloom saree",
      "Andhra Pradesh handloom sarees",
      "Mangalagiri cotton saree",
    ],
  });
}

export default async function SareeDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getServerProduct(id);

  if (!product) {
    return <SareeDetailsPageClient initialProduct={null} />;
  }

  const productUrl = `https://handloomstores.com/sarees/${encodeURIComponent(product.display_id || id)}`;
  const resolvedImages = getProductImages(product);
  const material = findAttributeValue(product, ["fabric", "material"]);
  const color = findAttributeValue(product, ["colour", "color"]);
  const inStock = product.stock_quantity === undefined || product.stock_quantity === null
    ? true
    : Number(product.stock_quantity) > 0;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            buildProductJsonLd({
              name: product.name,
              sku: product.display_id,
              description: product.description,
              url: productUrl,
              images: resolvedImages,
              price: product.price,
              discountPrice: product.discount_price,
              inStock,
              brand: product.shop?.name,
              shopName: product.shop?.name,
              material,
              color,
              attributes: (product.attributes || []).map((attr) => ({
                name: attr.name,
                value: attr.value ?? attr.option_value,
              })),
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
              { name: "Sarees", url: "https://handloomstores.com/sarees" },
              { name: product.name, url: productUrl },
            ])
          ),
        }}
      />
      <SareeDetailsPageClient initialProduct={product} />
    </>
  );
}
