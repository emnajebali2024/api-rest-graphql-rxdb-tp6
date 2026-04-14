const dbPromise = require('./db');

function toJson(doc) {
  return doc ? doc.toJSON() : null;
}

module.exports = {

  /* ───────── USERS ───────── */

  user: async ({ id }) => {
    const { users } = await dbPromise;
    const doc = await users.findOne(id).exec();
    return toJson(doc);
  },

  users: async () => {
    const { users } = await dbPromise;
    const docs = await users.find().exec();
    return docs.map(d => d.toJSON());
  },

  addUser: async ({ name, email, password }) => {
    const { users, createId, persistUsers } = await dbPromise;

    const user = await users.insert({
      id: createId(),
      name,
      email,
      password
    });

    await persistUsers(users);
    return user.toJSON();
  },

  updateUser: async ({ id, name, email, password }) => {
    const { users, persistUsers } = await dbPromise;

    const doc = await users.findOne(id).exec();
    if (!doc) return null;

    await doc.incrementalPatch({ name, email, password });

    await persistUsers(users);
    return doc.toJSON();
  },

  deleteUser: async ({ id }) => {
    const { users, devices, persistUsers } = await dbPromise;

    const user = await users.findOne(id).exec();
    if (!user) return false;

    /*  CASCADE DELETE DEVICES */
    const devs = await devices.find({ selector: { userId: id } }).exec();
    await Promise.all(devs.map(d => d.remove()));

    await user.remove();
    await persistUsers(users);

    return true;
  },

  /* ───────── DEVICES ───────── */

  devices: async ({ userId }) => {
    const { devices } = await dbPromise;

    const all = await devices.find().exec();
    return all.map(d => d.toJSON()).filter(d => d.userId === userId);
  },

  addDevice: async ({ userId, name, type, serialNumber, status }) => {
    const { db, createId } = await dbPromise;

    const user = await db.users.findOne(userId).exec();
    if (!user) throw new Error("User not found");

    const device = await db.devices.insert({
      id: createId(),
      userId,
      name,
      type,
      serialNumber,
      status
    });

    return device.toJSON();
  },

  deleteDevice: async ({ id }) => {
    const { devices } = await dbPromise;

    const doc = await devices.findOne(id).exec();
    if (!doc) return false;

    await doc.remove();
    return true;
  }
};