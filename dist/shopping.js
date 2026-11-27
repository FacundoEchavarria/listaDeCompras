export const statusLabel = { pending: 'Pendiente', checked: 'Comprado', unavailable: 'No había' };

export function itemStatus(product) {
  if (product.checked) return 'checked';
  return product.unavailable ? 'unavailable' : 'pending';
}

export function setItemStatus(product, status) {
  product.checked = status === 'checked';
  product.unavailable = status === 'unavailable';
}

export function purchaseCounts(products) {
  const counts = { pending: 0, checked: 0, unavailable: 0 };
  for (const product of products) counts[itemStatus(product)]++;
  return counts;
}

export function nextPurchaseProducts(products, onlyUnavailable = false) {
  return products
    .filter((product) => !onlyUnavailable || itemStatus(product) === 'unavailable')
    .map((product) => ({
      ...product,
      checked: false,
      unavailable: false,
      note: onlyUnavailable ? product.note ?? '' : '',
    }));
}
