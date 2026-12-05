"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ProductDetails from "@/components/Product/ProductDetails";
import { useApi } from "@/lib/ApiProvider";
import { useAuth } from "@/lib/AuthContext";
import type { Product, Shop } from "@/types";

const pendingProductDetailsFetches = new Map<string, Promise<Product>>();

function toShopSummary(product: Product | null | undefined): Shop | null {
  if (!product?.shop) return null;
  return {
    id: product.shop.display_id,
    shop_slug: product.shop.shop_slug,
    name: product.shop.name,
    logo_url: product.shop.shop_logo_url,
  };
}

type SareeDetailsPageClientProps = {
  initialProduct?: Product | null;
};

export default function SareeDetailsPageClient({ initialProduct = null }: SareeDetailsPageClientProps) {
  const { id } = useParams() as { id?: string };
  const api = useApi();
  const { auth, isLoading } = useAuth();
  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [shop, setShop] = useState<Shop | null>(() => toShopSummary(initialProduct));
  const [variants, setVariants] = useState<Product[]>([]);
  const [similarFromShop, setSimilarFromShop] = useState<Product[]>([]);
  const [similarFromOtherShops, setSimilarFromOtherShops] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(!initialProduct);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (initialProduct && (!id || initialProduct.display_id === id)) {
      setProduct(initialProduct);
      setShop(toShopSummary(initialProduct));
      setLoading(false);
      setError("");
    }
  }, [initialProduct, id]);

  useEffect(() => {
    let cancelled = false;

    const loadProduct = async () => {
      if (!id) return;
      if (isLoading) return;

      const hasMatchingInitialProduct = Boolean(initialProduct && initialProduct.display_id === id);
      if (!hasMatchingInitialProduct) {
        setLoading(true);
      }
      setError("");

      try {
        let responsePromise: Promise<Product>;

        if (pendingProductDetailsFetches.has(id)) {
          responsePromise = pendingProductDetailsFetches.get(id)!;
        } else {
          responsePromise = api.products
            .getProductDetails(id, {
              authenticated: !!auth,
            })
            .then((response) => response.product as Product);
          pendingProductDetailsFetches.set(id, responsePromise);
        }

        const fetchedProduct = await responsePromise;
        if (cancelled) return;

        setProduct(fetchedProduct);
        setShop(toShopSummary(fetchedProduct));
      } catch (err: any) {
        if (cancelled) return;
        if (!hasMatchingInitialProduct) {
          setError(err?.message || "Product not found");
        }
      } finally {
        if (pendingProductDetailsFetches.get(id)) {
          pendingProductDetailsFetches.delete(id);
        }
        if (!cancelled) setLoading(false);
      }
    };

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id, isLoading, api, auth, initialProduct]);

  useEffect(() => {
    let cancelled = false;

    const loadRibbons = async () => {
      if (!product || isLoading) return;

      const authenticated = !!auth;
      try {
        const [variantsResponse, similarShopResponse, similarOtherResponse] = await Promise.all([
          api.products.getProductVariants(product.display_id, { authenticated }),
          api.products.getSimilarProductsFromShop(product.display_id, { authenticated }),
          api.products.getSimilarProductsFromOtherShops(product.display_id, { authenticated }),
        ]);

        if (cancelled) return;
        setVariants(variantsResponse.data || []);
        setSimilarFromShop(similarShopResponse.data || []);
        setSimilarFromOtherShops(similarOtherResponse.data || []);
      } catch (err) {
        if (cancelled) return;
        setVariants([]);
        setSimilarFromShop([]);
        setSimilarFromOtherShops([]);
      }
    };

    loadRibbons();

    return () => {
      cancelled = true;
    };
  }, [product, isLoading, api, auth]);

  if (loading) {
    return <div className="px-4 py-8 text-sm text-slate-600">Loading product...</div>;
  }

  if (error) {
    return <div className="px-4 py-8 text-sm text-rose-600">{error}</div>;
  }

  if (!product) {
    return <div className="px-4 py-8 text-sm text-slate-600">Product not found.</div>;
  }

  return (
    <ProductDetails
      product={product}
      shop={shop}
      variants={variants}
      similarFromShop={similarFromShop}
      similarFromOtherShops={similarFromOtherShops}
    />
  );
}
