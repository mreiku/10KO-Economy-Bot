const shopItems = [
  {
    id: "coin_boost_24h",
    emoji: ":four_leaf_clover:",
    name: "Forager Charm",
    description: "Doubles KOCash earned from /supply and /gather for 24 hours",
    cost: 500,
    currency: "gems",
    type: "charm",
  },
  {
    id: "vip_badge",
    emoji: ":military_medal:",
    name: "Golden Survivor Badge",
    description: "A rare badge for veteran survivors",
    cost: 1500,
    currency: "gems",
    type: "badge",
  },
  {
    id: "mystery_box",
    emoji: ":package:",
    name: "Abandoned Crate",
    description: "A mysterious crate found in the forest",
    cost: 5000,
    currency: "coins",
    type: "crate",
  },
];

function getShopItem(itemId) {
  return shopItems.find((item) => item.id === itemId);
}

module.exports = {
  shopItems,
  getShopItem,
};
