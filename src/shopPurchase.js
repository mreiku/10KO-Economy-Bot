const {
  addItem,
  getUser,
  removeCoins,
  removeGems,
  setBoost,
} = require("./database");

const BOOST_DURATION_MS = 24 * 60 * 60 * 1000;
const BOOST_MULTIPLIER = 2;

function normalizePurchaseQuantity(quantity) {
  const number = Number(quantity);

  if (!Number.isInteger(number) || number < 1) {
    throw new TypeError("quantity must be a positive integer.");
  }

  return number;
}

function getCurrencyBalance(user, currency) {
  if (currency === "coins") {
    return user.coins;
  }

  if (currency === "gems") {
    return user.gems;
  }

  throw new Error(`Unsupported currency: ${currency}`);
}

function removeCurrency(userId, currency, amount) {
  if (currency === "coins") {
    return removeCoins(userId, amount);
  }

  if (currency === "gems") {
    return removeGems(userId, amount);
  }

  throw new Error(`Unsupported currency: ${currency}`);
}

function purchaseShopItem(userId, item, now = Date.now(), quantity = 1) {
  const purchaseQuantity = normalizePurchaseQuantity(quantity);

  if (item.id === "coin_boost_24h" && purchaseQuantity !== 1) {
    return {
      ok: false,
      reason: "unsupported_quantity",
      item,
      quantity: purchaseQuantity,
      totalCost: item.cost * purchaseQuantity,
      user: getUser(userId),
    };
  }

  const user = getUser(userId);
  const totalCost = item.cost * purchaseQuantity;
  const balance = getCurrencyBalance(user, item.currency);

  if (balance < totalCost) {
    return {
      ok: false,
      reason: "insufficient_funds",
      item,
      quantity: purchaseQuantity,
      totalCost,
      user,
    };
  }

  const updatedUser = removeCurrency(userId, item.currency, totalCost);

  if (!updatedUser) {
    return {
      ok: false,
      reason: "insufficient_funds",
      item,
      quantity: purchaseQuantity,
      totalCost,
      user: getUser(userId),
    };
  }

  let effect =
    purchaseQuantity === 1
      ? ":package: Added to your backpack."
      : `:package: Added ${purchaseQuantity.toLocaleString()} ${item.name} to your backpack.`;

  if (item.id === "coin_boost_24h") {
    const boostStartsAt = Math.max(now, user.boost_until);
    const boostUntil = boostStartsAt + BOOST_DURATION_MS;

    setBoost(userId, boostUntil, BOOST_MULTIPLIER);
    effect = `:four_leaf_clover: 2x KOCash from /supply and /gather active until <t:${Math.floor(boostUntil / 1000)}:R>.`;
  } else {
    addItem(userId, item.id, purchaseQuantity);
  }

  return {
    ok: true,
    effect,
    item,
    quantity: purchaseQuantity,
    totalCost,
    user: getUser(userId),
  };
}

module.exports = {
  purchaseShopItem,
};
