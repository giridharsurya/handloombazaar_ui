"use client";

import React from "react";
import Link from "next/link";
import Ribbon from "@/components/Ribbon/Ribbon";
import Icon from "@/components/Icon/Icon";

type ShopRibbonItem = {
  display_id: string;
  shop_slug?: string;
  name: string;
  shop_logo_url: string;
};

type Props = {
  shops: ShopRibbonItem[];
  onShopClick?: (shop: ShopRibbonItem) => void;
};

export default function ShopRibbon({ shops, onShopClick }: Props) {
  return (
    <Ribbon
      title="Shops"
      action={
        <Link href="/shops" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-rose-600 shadow-sm transition hover:bg-slate-100 dark:border dark:border-gray-700 dark:bg-gray-800 dark:text-rose-400 dark:hover:bg-gray-700">
          View all
        </Link>
      }
      items={shops}
      renderItem={(shop) => (
        <Icon
          imageUrl={shop.shop_logo_url}
          label={shop.name}
          href={shop.shop_slug ? `/shops/${encodeURIComponent(shop.shop_slug)}` : undefined}
          onClick={shop.shop_slug ? undefined : () => onShopClick?.(shop)}
          variant="shop"
        />
      )}
      className="!mx-0 !rounded-3xl !border !border-slate-200 dark:!border-gray-800 !shadow-sm !py-6 !px-6"
    />
  );
}
