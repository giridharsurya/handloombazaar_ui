import type { Metadata } from "next";

export function jsonLdScript(data: Record<string, unknown>) {
  return JSON.stringify(data);
}

export function buildWebSiteJsonLd({
  url,
  name = "Handloom Stores",
  description,
}: {
  url: string;
  name?: string;
  description?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    description: description || "Authentic Mangalagiri handloom sarees and Andhra Pradesh cotton weaves from trusted local weaving stores.",
    url,
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "Handloom Stores",
      url: "https://handloomstores.com",
      logo: "https://handloomstores.com/images/logo.png",
    },
    potentialAction: {
      "@type": "SearchAction",
      target: "https://handloomstores.com/sarees?search={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildItemListJsonLd({
  name,
  description,
  url,
  itemCount,
}: {
  name: string;
  description: string;
  url: string;
  itemCount?: number;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    description,
    url,
    numberOfItems: itemCount ?? 0,
  };
}

export function resolveSeoImageUrl(src?: string | null): string | undefined {
  if (!src) return undefined;
  const trimmed = String(src).trim();
  if (!trimmed || trimmed.startsWith("blob:") || trimmed.startsWith("data:")) return undefined;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  const apiBase = getApiBaseUrl();
  const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${apiBase}${path}`;
}

export function buildProductJsonLd({
  name,
  description,
  url,
  sku,
  image,
  images,
  price,
  discountPrice,
  inStock = true,
  currency = "INR",
  brand,
  shopName,
  material,
  color,
  attributes,
}: {
  name: string;
  description?: string | null;
  url: string;
  sku?: string | null;
  image?: string | null;
  images?: Array<string | null | undefined>;
  price?: number | null;
  discountPrice?: number | null;
  inStock?: boolean;
  currency?: string;
  brand?: string | null;
  shopName?: string | null;
  material?: string | null;
  color?: string | null;
  attributes?: Array<{ name?: string | null; value?: string | null }>;
}) {
  const resolvedImages = Array.from(
    new Set(
      [...(images || []), image]
        .map((item) => resolveSeoImageUrl(item))
        .filter((item): item is string => Boolean(item))
    )
  );

  const parsedDiscount = discountPrice !== null && discountPrice !== undefined ? Number(discountPrice) : NaN;
  const parsedBase = price !== null && price !== undefined ? Number(price) : NaN;
  const effectivePrice =
    Number.isFinite(parsedDiscount) && parsedDiscount > 0
      ? parsedDiscount
      : Number.isFinite(parsedBase) && parsedBase > 0
        ? parsedBase
        : null;

  const additionalProperty = (attributes || [])
    .filter((attr) => Boolean(String(attr?.name || "").trim()) && Boolean(String(attr?.value || "").trim()))
    .map((attr) => ({
      "@type": "PropertyValue",
      name: String(attr.name).trim(),
      value: String(attr.value).trim(),
    }));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    sku: sku || undefined,
    description:
      description ||
      `${name} by ${shopName || brand || "Handloom Stores"} is an authentic Mangalagiri handloom saree from Andhra Pradesh.`,
    image: resolvedImages.length > 0 ? resolvedImages : undefined,
    url,
    material: material || undefined,
    color: color || undefined,
    brand: {
      "@type": "Brand",
      name: brand || shopName || "Handloom Stores",
    },
    offers:
      effectivePrice !== null
        ? {
            "@type": "Offer",
            url,
            priceCurrency: currency,
            price: effectivePrice,
            availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: shopName
              ? {
                  "@type": "Organization",
                  name: shopName,
                }
              : undefined,
          }
        : undefined,
    manufacturer: shopName
      ? {
          "@type": "Organization",
          name: shopName,
        }
      : undefined,
    additionalProperty: additionalProperty.length > 0 ? additionalProperty : undefined,
  };
}

export function buildShopJsonLd({
  name,
  description,
  url,
  city,
  address,
  telephone,
  sameAs,
  image,
}: {
  name: string;
  description?: string | null;
  url: string;
  city?: string | null;
  address?: string | null;
  telephone?: string | null;
  sameAs?: Array<string | null | undefined>;
  image?: string | null;
}) {
  const resolvedImage = resolveSeoImageUrl(image);
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name,
    description: description || `${name} offers authentic Mangalagiri handloom sarees and Andhra Pradesh cotton weaves from trusted local weaving traditions.`,
    url,
    logo: resolvedImage || undefined,
    image: resolvedImage || undefined,
    telephone: telephone || undefined,
    areaServed: "Andhra Pradesh",
    address: address || city
      ? {
          "@type": "PostalAddress",
          streetAddress: address || undefined,
          addressLocality: city || undefined,
          addressRegion: city ? "Andhra Pradesh" : undefined,
          addressCountry: "IN",
        }
      : undefined,
    sameAs: (sameAs || []).filter((value): value is string => Boolean(value)),
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildCollectionJsonLd({
  name,
  description,
  url,
  image,
}: {
  name: string;
  description?: string | null;
  url: string;
  image?: string | null;
}) {
  const resolvedImage = resolveSeoImageUrl(image);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description: description || `${name} is a curated Mangalagiri handloom collection celebrating Andhra Pradesh weaving heritage, cotton sarees, and handcrafted textile stories.`,
    url,
    image: resolvedImage || undefined,
  };
}

const DEFAULT_API_BASE_URL = "http://localhost:8000";

export function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || process.env.API_BASE_URL?.replace(/\/$/, "") || DEFAULT_API_BASE_URL;
}

export function stripHtml(value?: string | null) {
  if (!value) return "";
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function toMetadataText(value?: string | null, fallback = "") {
  const normalized = stripHtml(value);
  return normalized || fallback;
}

export function truncateText(value?: string | null, maxLength = 180) {
  const text = toMetadataText(value).trim();
  if (!text) return "";
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

export function buildKeywordSet(values: Array<string | null | undefined>) {
  const keywords = new Set<string>();
  values.forEach((value) => {
    const text = stripHtml(value || "").trim();
    if (!text) return;
    const tokens = text
      .split(/[^a-zA-Z0-9\u0900-\u097F]+/)
      .map((token) => token.trim())
      .filter(Boolean);
    tokens.forEach((token) => {
      if (token.length > 2) keywords.add(token);
    });
  });
  return Array.from(keywords).slice(0, 20);
}

export function buildEntityMetadata({
  title,
  description,
  path,
  keywords,
  ogImage,
  robots,
}: {
  title: string;
  description?: string | null;
  path: string;
  keywords?: Array<string | null | undefined>;
  ogImage?: string | null;
  robots?: Metadata["robots"];
}): Metadata {
  const safeDescription = truncateText(description, 180) || "Explore authentic Mangalagiri handloom sarees and Andhra Pradesh cotton weaves from trusted local weaving stores.";
  const keywordList = [...new Set(
    [
      ...(keywords || []).filter((value): value is string => typeof value === "string" && value.trim().length > 0),
      "Mangalagiri handloom sarees",
      "Andhra Pradesh handloom sarees",
      "Mangalagiri cotton sarees",
      "Andhra Pradesh handloom stores",
      "Mangalagiri weavers",
      "handwoven sarees",
    ]
      .flatMap((value) => value.split(/[,/|]+/))
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
  )].slice(0, 25);
  const canonicalUrl = new URL(path, "https://handloomstores.com").toString();
  const resolvedOgImage = resolveSeoImageUrl(ogImage) || "https://handloomstores.com/images/logo.png";

  return {
    title,
    description: safeDescription,
    keywords: keywordList,
    robots,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description: safeDescription,
      type: "website",
      siteName: "Handloom Stores",
      url: canonicalUrl,
      images: [resolvedOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: safeDescription,
      images: [resolvedOgImage],
    },
  };
}

export async function fetchPublicJson<T>(path: string): Promise<T> {
  const base = getApiBaseUrl();
  const response = await fetch(`${base}${path}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}: ${response.status}`);
  }

  return (await response.json()) as T;
}
