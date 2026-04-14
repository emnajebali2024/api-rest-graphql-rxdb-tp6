const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');

const { createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');
const { wrappedValidateAjvStorage } = require('rxdb/plugins/validate-ajv');

/* DEV MODE (important pour debug RxDB) */
const { addRxPlugin } = require('rxdb');
const { RxDBDevModePlugin } = require('rxdb/plugins/dev-mode');
addRxPlugin(RxDBDevModePlugin);

/* ───────────────── PATH ───────────────── */
const DATA_DIR = path.join(__dirname, 'data');
const SNAPSHOT_FILE = path.join(DATA_DIR, 'users.snapshot.json');

/* ───────────────── USER SCHEMA ───────────────── */
const userSchema = {
  title: "user schema",
  version: 0,
  primaryKey: "id",
  type: "object",

  additionalProperties: false,

  properties: {
    id: {
      type: "string",
      maxLength: 100
    },
    name: {
      type: "string",
      maxLength: 120
    },
    email: {
      type: "string",
      maxLength: 190
    },
    password: {
      type: "string",
      maxLength: 255
    }
  },

  required: ["id", "name", "email", "password"]
};

/* ───────────────── DEVICE SCHEMA ───────────────── */
const deviceSchema = {
  title: "device schema",
  version: 0,
  primaryKey: "id",
  type: "object",

  additionalProperties: false,

  properties: {
    id: { type: "string", maxLength: 100 },
    userId: { type: "string", maxLength: 100 },
    name: { type: "string", maxLength: 120 },
    type: { type: "string", maxLength: 50 },
    serialNumber: { type: "string", maxLength: 100 },
    status: { type: "string", maxLength: 30 }
  },

  required: [
    "id",
    "userId",
    "name",
    "type",
    "serialNumber",
    "status"
  ]
};

/* ───────────────── SNAPSHOT ───────────────── */
async function loadSnapshot() {
  try {
    const raw = await fs.readFile(SNAPSHOT_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function persistUsers(usersCollection) {
  await fs.mkdir(DATA_DIR, { recursive: true });

  const docs = await usersCollection.find().exec();
  const data = docs.map(d => d.toJSON());

  await fs.writeFile(
    SNAPSHOT_FILE,
    JSON.stringify(data, null, 2)
  );
}

/* ───────────────── INIT DB ───────────────── */
async function initDatabase() {

  const db = await createRxDatabase({
    name: 'tp-rxdb',
    storage: wrappedValidateAjvStorage({
      storage: getRxStorageMemory()
    }),
    multiInstance: false,
    eventReduce: true
  });

  await db.addCollections({
    users: { schema: userSchema },
    devices: { schema: deviceSchema }
  });

  const initial = await loadSnapshot();

  if (initial.length > 0) {
    await db.users.bulkInsert(initial);
  }

  return {
    db,
    users: db.users,
    devices: db.devices,
    persistUsers,
    createId: () => randomUUID()
  };
}

module.exports = initDatabase();