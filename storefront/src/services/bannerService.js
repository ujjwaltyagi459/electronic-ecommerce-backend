/**
 * Dynamic Banner & Promotion Eligibility Service
 * Filters active, date-eligible, and valid product/category slides sorted by displayOrder.
 */

export function isWithinDateWindow(item, nowMs = Date.now()) {
  if (item.startDate) {
    const start = Date.parse(item.startDate);
    if (!Number.isNaN(start) && nowMs < start) return false;
  }
  if (item.expiryDate) {
    const end = Date.parse(`${item.expiryDate}T23:59:59`);
    if (!Number.isNaN(end) && nowMs > end) return false;
  }
  return true;
}

export function getEligibleSlides(banners = [], products = [], nowMs = Date.now()) {
  return banners
    .filter((b) => {
      if (b.active === false) return false;
      if (!isWithinDateWindow(b, nowMs)) return false;
      if (b.linkedProductId) {
        const prod = products.find((p) => p.id === b.linkedProductId);
        if (!prod || prod.status !== 'active') return false;
      }
      return Boolean(b.image && b.title);
    })
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
    .map((b) => {
      if (b.linkedProductId) {
        const prod = products.find((p) => p.id === b.linkedProductId);
        if (prod) {
          return {
            ...b,
            image: b.image || prod.image,
            price: prod.price,
            mrp: prod.mrp,
            discountLabel: prod.discount > 0 ? `${prod.discount}% Off` : b.discountLabel,
            ctaLink: b.ctaLink || `/products/${prod.id}`,
          };
        }
      }
      return b;
    });
}
