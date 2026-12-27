const { MongoClient } = require('mongodb');
let client;

module.exports = async (req, res) => {
  const key = process.env.SYNC_KEY;
  if (!key || req.headers['x-sync-key'] !== key) return res.status(401).send('Wrong passcode');
  if (req.method !== 'POST' || !Array.isArray(req.body)) return res.status(400).send('Bad request');
  try {
    client = client || new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const ops = req.body.map(n => ({
      updateOne: {
        filter: { time: Number(n.time) },
        update: { $set: { text: String(n.text) } },
        upsert: true
      }
    }));
    if (ops.length) await client.db('diary').collection('notes').bulkWrite(ops);
    res.status(200).json({ saved: ops.length });
  } catch (e) {
    console.error(e);
    res.status(500).send('Database error');
  }
};
