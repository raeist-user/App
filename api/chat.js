const { MongoClient, ObjectId } = require('mongodb');
let client;

module.exports = async (req, res) => {
  const key = process.env.CHAT_KEY;
  if (!key || req.headers['x-chat-key'] !== key) return res.status(401).send('Wrong passcode');
  try {
    client = client || new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const chat = client.db('diary').collection('chat');
    if (req.method === 'POST') {
      const { name, text, audio } = req.body || {};
      if (!name || (!text && !audio) || String(audio || '').length > 1000000) return res.status(400).send('Bad request');
      const doc = { name: String(name).slice(0, 30) };
      if (audio) doc.audio = String(audio);
      else doc.text = String(text).slice(0, 1000);
      await chat.insertOne(doc);
      return res.status(200).send('ok');
    }
    if (req.query.id) {
      const m = await chat.findOne({ _id: new ObjectId(String(req.query.id)) });
      return res.status(200).send((m && m.audio) || '');
    }
    const list = await chat.aggregate([
      { $sort: { _id: -1 } },
      { $limit: 40 },
      { $project: { name: 1, text: 1, voice: { $eq: [{ $type: '$audio' }, 'string'] } } }
    ]).toArray();
    res.status(200).json(list.reverse().map(m => ({ id: String(m._id), name: m.name, text: m.text, voice: m.voice })));
  } catch (e) {
    console.error(e);
    res.status(500).send('Database error');
  }
};
