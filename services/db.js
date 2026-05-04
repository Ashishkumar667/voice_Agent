const { MongoClient } = require("mongodb");

let client;
let collection;

async function connectDB() {
  if (collection) return collection;

  const uri = process.env.MONGO_URI || "mongodb://localhost:27017/";
  const dbName = process.env.MONGO_DB || "local";
  const collectionName = process.env.MONGO_COLLECTION || "transcripts";

  client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  collection = db.collection(collectionName);

  console.log(`[db] Connected to MongoDB: db=${dbName} collection=${collectionName}`);
  return collection;
}

async function createTranscript(doc) {
  const col = await connectDB();
  const now = new Date();
  const result = await col.insertOne({
    ...doc,
    createdAt: now,
    updatedAt: now,
    status: "in_progress",
    answers: [],
  });
  return result.insertedId;
}

async function appendAnswer(callSid, answer) {
  const col = await connectDB();
  await col.updateOne(
    { callSid },
    {
      $push: { answers: answer },
      $set: { updatedAt: new Date() },
    }
  );
}

async function finalizeTranscript(callSid, status = "completed") {
  const col = await connectDB();
  await col.updateOne(
    { callSid },
    { $set: { status, completedAt: new Date(), updatedAt: new Date() } }
  );
}

async function getTranscript(callSid) {
  const col = await connectDB();
  return col.findOne({ callSid });
}

module.exports = {
  connectDB,
  createTranscript,
  appendAnswer,
  finalizeTranscript,
  getTranscript,
};
