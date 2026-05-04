const shopItems = [
  {
    id: "coin_boost_24h",
    emoji: ":zap:",
    name: "2x Coin Boost - 24 Hours",
    cost: 500,
    currency: "gems",
    type: "boost",
  },
  {
    id: "vip_badge",
    emoji: ":star:",
    name: "VIP Badge",
    cost: 1500,
    currency: "gems",
    type: "collectible",
  },
  {
    id: "mystery_box",
    emoji: ":package:",
    name: "Mystery Box",
    cost: 5000,
    currency: "coins",
    type: "collectible",
  },
];

function getShopItem(itemId) {
  return shopItems.find((item) => item.id === itemId);
}

module.exports = {
  shopItems,
  getShopItem,
};
