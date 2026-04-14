const fs = require('fs');
const path = require('path');
const express = require('express');
const { buildSchema } = require('graphql');
const { createHandler } = require('graphql-http/lib/use/express');

const dbPromise = require('./db');
const resolver = require('./userResolver');

const app = express();
const port = 5000;

app.use(express.json());

const schema = buildSchema(
  fs.readFileSync(path.join(__dirname, 'schema.gql'), 'utf8')
);

/* ───────── HOME ───────── */
app.get('/', (req, res) => {
  res.json({ message: "REST + GraphQL + RxDB TP OK" });
});

/* ───────── GRAPHQL ───────── */
app.all('/graphql', createHandler({
  schema,
  rootValue: resolver
}));

/* ───────── REST USERS ───────── */

app.get('/users', async (req, res) => {
  const { users } = await dbPromise;
  const data = await users.find().exec();
  res.json(data.map(d => d.toJSON()));
});

app.get('/users/:id', async (req, res) => {
  const { users } = await dbPromise;
  const doc = await users.findOne(req.params.id).exec();

  if (!doc) return res.status(404).json({ error: "Not found" });

  res.json(doc.toJSON());
});

app.post('/users', async (req, res) => {
  const created = await resolver.addUser(req.body);
  res.status(201).json(created);
});

app.put('/users/:id', async (req, res) => {
  const updated = await resolver.updateUser({
    id: req.params.id,
    ...req.body
  });

  if (!updated) return res.status(404).json({ error: "Not found" });

  res.json(updated);
});

app.delete('/users/:id', async (req, res) => {
  const ok = await resolver.deleteUser({ id: req.params.id });

  if (!ok) return res.status(404).json({ error: "Not found" });

  res.json({ message: "deleted" });
});

/* ───────── REST DEVICES ───────── */

app.post('/devices', async (req, res) => {
  try {
    const device = await resolver.addDevice(req.body);
    res.status(201).json(device);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/devices/:userId', async (req, res) => {
  const { devices } = await dbPromise;

  const all = await devices.find().exec();
  const result = all.map(d => d.toJSON())
                    .filter(d => d.userId === req.params.userId);

  res.json(result);
});

app.delete('/devices/:id', async (req, res) => {
  const ok = await resolver.deleteDevice({ id: req.params.id });

  if (!ok) return res.status(404).json({ error: "Not found" });

  res.json({ message: "deleted" });
});

/* ───────── START ───────── */
app.listen(port, () => {
  console.log(`Server: http://localhost:${port}`);
  console.log(`GraphQL: http://localhost:${port}/graphql`);
});