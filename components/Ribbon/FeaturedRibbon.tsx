"use client";

import React from "react";
import Link from "next/link";
import Ribbon from "@/components/Ribbon/Ribbon";
import Product from "@/components/Product/Product";
// Featured items should be provided by parent via `items` prop or fetched by a wrapper.
import type { Product as ProductType } from "@/types";
import type { ProductListItem } from "@/types/apiTypes";

type RibbonProduct = ProductType | ProductListItem;

type Props = {
  items?: RibbonProduct[];
};

export default function FeaturedRibbon({ items = [] }: Props) {
  return (
    <Ribbon
      title="Featured Sarees"
      action={
        <Link href="/featured" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-rose-600 shadow-sm transition hover:bg-slate-100 dark:border dark:border-gray-700 dark:bg-gray-800 dark:text-rose-400 dark:hover:bg-gray-700">
          View all
        </Link>
      }
      items={items}
      renderItem={(product: RibbonProduct) => (
        <div className="w-[12.5rem] min-w-0 flex-shrink-0">
          <Product product={product} size="default" />
        </div>
      )}
      className="!mx-0 !rounded-3xl !border !border-slate-200 dark:!border-gray-800 !shadow-sm !py-6 !px-6"
    />
  );
}
