const shopItems = [
  {
    id: "coin_boost_24h",
    name: "2x Coin Boost - 24 Hours",
    cost: 20,
    currency: "gems",
    type: "boost",
  },
  {
    id: "vip_badge",
    name: "VIP Badge",
    cost: 50,
    currency: "gems",
    type: "collectible",
  },
  {
    id: "mystery_box",
    name: "Mystery Box",
    cost: 1000,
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
