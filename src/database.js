const path = require("node:path");
const Database = require("better-sqlite3");

const db = new Database(path.join(__dirname, "..", "economy.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    coins INTEGER DEFAULT 0,
    gems INTEGER DEFAULT 0,
    last_daily INTEGER DEFAULT 0,
    last_work INTEGER DEFAULT 0,
    boost_until INTEGER DEFAULT 0,
    boost_multiplier REAL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    item_id TEXT,
    quantity INTEGER DEFAULT 1
  );
`);

const statements = {
  getUser: db.prepare("SELECT * FROM users WHERE user_id = ?"),
  createUser: db.prepare("INSERT OR IGNORE INTO users (user_id) VALUES (?)"),
  addCoins: db.prepare("UPDATE users SET coins = coins + ? WHERE user_id = ?"),
  addGems: db.prepare("UPDATE users SET gems = gems + ? WHERE user_id = ?"),
  removeCoins: db.prepare(
    "UPDATE users SET coins = coins - ? WHERE user_id = ? AND coins >= ?"
  ),
  removeGems: db.prepare(
    "UPDATE users SET gems = gems - ? WHERE user_id = ? AND gems >= ?"
  ),
  setLastDaily: db.prepare("UPDATE users SET last_daily = ? WHERE user_id = ?"),
  setLastWork: db.prepare("UPDATE users SET last_work = ? WHERE user_id = ?"),
  setBoost: db.prepare(
    "UPDATE users SET boost_until = ?, boost_multiplier = ? WHERE user_id = ?"
  ),
  addItem: db.prepare(
    "INSERT INTO inventory (user_id, item_id, quantity) VALUES (?, ?, ?)"
  ),
  getInventory: db.prepare(
    `SELECT item_id, SUM(quantity) AS quantity
     FROM inventory
     WHERE user_id = ?
     GROUP BY item_id
     HAVING quantity > 0
     ORDER BY item_id`
  ),
  getTopSurvivors: db.prepare(
    `SELECT user_id, coins, gems
     FROM users
     WHERE coins > 0 OR gems > 0
     ORDER BY coins DESC, gems DESC, user_id ASC
     LIMIT ?`
  ),
};

function normalizeUserId(userId) {
  if (userId === undefined || userId === null) {
    throw new TypeError("userId is required.");
  }

  const id = String(userId).trim();

  if (!id) {
    throw new TypeError("userId cannot be empty.");
  }

  return id;
}

function normalizeInteger(value, name) {
  const number = Number(value);

  if (!Number.isInteger(number) || number < 0) {
    throw new TypeError(`${name} must be a non-negative integer.`);
  }

  return number;
}

function normalizePositiveInteger(value, name) {
  const number = normalizeInteger(value, name);

  if (number < 1) {
    throw new TypeError(`${name} must be greater than 0.`);
  }

  return number;
}

function normalizeItemId(itemId) {
  if (itemId === undefined || itemId === null) {
    throw new TypeError("itemId is required.");
  }

  const id = String(itemId).trim();

  if (!id) {
    throw new TypeError("itemId cannot be empty.");
  }

  return id;
}

function normalizeMultiplier(value) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new TypeError("boostMultiplier must be a non-negative number.");
  }

  return number;
}

function createUser(userId) {
  const id = normalizeUserId(userId);

  statements.createUser.run(id);

  return statements.getUser.get(id);
}

function getUser(userId) {
  const id = normalizeUserId(userId);
  const user = statements.getUser.get(id);

  return user || createUser(id);
}

function addCoins(userId, amount) {
  const id = normalizeUserId(userId);
  const coins = normalizeInteger(amount, "amount");

  createUser(id);
  statements.addCoins.run(coins, id);

  return getUser(id);
}

function addGems(userId, amount) {
  const id = normalizeUserId(userId);
  const gems = normalizeInteger(amount, "amount");

  createUser(id);
  statements.addGems.run(gems, id);

  return getUser(id);
}

function removeCoins(userId, amount) {
  const id = normalizeUserId(userId);
  const coins = normalizeInteger(amount, "amount");

  createUser(id);

  const result = statements.removeCoins.run(coins, id, coins);

  if (result.changes === 0) {
    return false;
  }

  return getUser(id);
}

function removeGems(userId, amount) {
  const id = normalizeUserId(userId);
  const gems = normalizeInteger(amount, "amount");

  createUser(id);

  const result = statements.removeGems.run(gems, id, gems);

  if (result.changes === 0) {
    return false;
  }

  return getUser(id);
}

function setLastDaily(userId, timestamp) {
  const id = normalizeUserId(userId);
  const lastDaily = normalizeInteger(timestamp, "timestamp");

  createUser(id);
  statements.setLastDaily.run(lastDaily, id);

  return getUser(id);
}

function setLastWork(userId, timestamp) {
  const id = normalizeUserId(userId);
  const lastWork = normalizeInteger(timestamp, "timestamp");

  createUser(id);
  statements.setLastWork.run(lastWork, id);

  return getUser(id);
}

function setBoost(userId, boostUntil, boostMultiplier) {
  const id = normalizeUserId(userId);
  const until = normalizeInteger(boostUntil, "boostUntil");
  const multiplier = normalizeMultiplier(boostMultiplier);

  createUser(id);
  statements.setBoost.run(until, multiplier, id);

  return getUser(id);
}

function addItem(userId, itemId, quantity = 1) {
  const id = normalizeUserId(userId);
  const item = normalizeItemId(itemId);
  const itemQuantity = normalizePositiveInteger(quantity, "quantity");

  createUser(id);
  statements.addItem.run(id, item, itemQuantity);

  return getInventory(id);
}

function getInventory(userId) {
  const id = normalizeUserId(userId);

  createUser(id);

  return statements.getInventory.all(id);
}

function getTopSurvivors(limit = 10) {
  const rowLimit = normalizePositiveInteger(limit, "limit");

  return statements.getTopSurvivors.all(rowLimit);
}

module.exports = {
  getUser,
  createUser,
  addCoins,
  addGems,
  removeCoins,
  removeGems,
  setLastDaily,
  setLastWork,
  setBoost,
  addItem,
  getInventory,
  getTopSurvivors,
};
