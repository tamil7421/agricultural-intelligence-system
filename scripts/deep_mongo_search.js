const mongoose = require('../backend/node_modules/mongoose');
require('../backend/node_modules/dotenv').config({ path: 'backend/.env' });

async function deepSearch() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
  const admin = mongoose.connection.db.admin();
  const dbs = await admin.listDatabases();
  
  const keywords = ['sakthi', 'sansika', 'sudhars', 'vishnu'];
  console.log('Searching all databases:', dbs.databases.map(d => d.name));

  for (const dbInfo of dbs.databases) {
    const db = mongoose.connection.client.db(dbInfo.name);
    const cols = await db.listCollections().toArray();
    for (const c of cols) {
      const cursor = db.collection(c.name).find({});
      while (await cursor.hasNext()) {
        const doc = await cursor.next();
        const jsonStr = JSON.stringify(doc).toLowerCase();
        for (const kw of keywords) {
          if (jsonStr.includes(kw)) {
            console.log(`[MATCH] DB: ${dbInfo.name}, Col: ${c.name}, Keyword: ${kw}`);
            console.log(JSON.stringify(doc));
          }
        }
      }
    }
  }
  console.log('Deep search finished.');
  await mongoose.disconnect();
}
deepSearch().catch(console.error);

