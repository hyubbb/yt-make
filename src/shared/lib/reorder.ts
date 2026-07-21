export const reorder = <Item>(items: readonly Item[], fromIndex: number, toIndex: number): readonly Item[] => {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= items.length || toIndex >= items.length) {
    return items;
  }

  const nextItems = [...items];
  const removedItems = nextItems.splice(fromIndex, 1);
  const removedItem = removedItems[0];

  if (removedItem === undefined) {
    return items;
  }

  nextItems.splice(toIndex, 0, removedItem);
  return nextItems;
};
