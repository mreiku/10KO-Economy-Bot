const {
  addItem,
  getUser,
  removeCoins,
  removeGems,
  setBoost,
} = require("./database");

const BOOST_DURATION_MS = 24 * 60 * 60 * 1000;
const BOOST_MULTIPLIER = 2;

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

function purchaseShopItem(userId, item, now = Date.now()) {
  const user = getUser(userId);
  const balance = getCurrencyBalance(user, item.currency);

  if (balance < item.cost) {
    return {
      ok: false,
      reason: "insufficient_funds",
      item,
      user,
    };
  }

  const updatedUser = removeCurrency(userId, item.currency, item.cost);

  if (!updatedUser) {
    return {
      ok: false,
      reason: "insufficient_funds",
      item,
      user: getUser(userId),
    };
  }

  let effect = ":package: Added to your inventory.";

  if (item.id === "coin_boost_24h") {
    const boostStartsAt = Math.max(now, user.boost_until);
    const boostUntil = boostStartsAt + BOOST_DURATION_MS;

    setBoost(userId, boostUntil, BOOST_MULTIPLIER);
    effect = `:zap: 2x coin boost active until <t:${Math.floor(boostUntil / 1000)}:R>.`;
  } else {
    addItem(userId, item.id, 1);
  }

  return {
    ok: true,
    effect,
    item,
    user: getUser(userId),
  };
}

module.exports = {
  purchaseShopItem,
};
