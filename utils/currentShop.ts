import Shop from "../models/shop";

/**
 * Products and events keep a snapshot of their shop at creation time.
 * That snapshot's avatar can become stale (or its Cloudinary asset can be
 * deleted) after a seller updates the shop profile. Merge the current shop
 * document into list responses so cards always render the latest logo/name.
 */
export async function withCurrentShop(items: any[]): Promise<any[]> {
  if (!Array.isArray(items) || items.length === 0) return items;

  const shopIds = Array.from(
    new Set(
      items
        .map((item) => item?.shopId || item?.shop?._id)
        .filter(Boolean)
        .map((id) => String(id))
    )
  );

  if (shopIds.length === 0) return items;

  const shops = await Shop.find({ _id: { $in: shopIds } }).lean();
  const shopsById = new Map(
    shops.map((shop: any) => [String(shop._id), shop])
  );

  return items.map((item) => {
    const shop = shopsById.get(String(item?.shopId || item?.shop?._id));
    if (!shop) return item;

    const plainItem =
      typeof item.toObject === "function" ? item.toObject() : item;

    return { ...plainItem, shop };
  });
}
