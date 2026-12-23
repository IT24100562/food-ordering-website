export function resolveCartAvailability(items, menu) {
  const menuById = new Map(menu.map((item) => [item.id, item]));
  const availableItems = [];
  const unavailableItems = [];

  for (const cartItem of items) {
    const dish = menuById.get(cartItem.id);
    if (dish) {
      availableItems.push({ ...dish, quantity: cartItem.quantity });
    } else {
      unavailableItems.push(cartItem);
    }
  }

  return { availableItems, unavailableItems };
}
