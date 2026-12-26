const mongoose = require('../backend/node_modules/mongoose');
require('../backend/node_modules/dotenv').config({ path: 'backend/.env' });

async function search() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
  const db = mongoose.connection.db;
  const cols = await db.listCollections().toArray();
  const terms = ['sakthi', 'sansika', 'sudhars', 'vishnupriya', '9288', 'sanja', 'keerthi', '3011'];
  
  console.log('Searching', cols.length, 'collections in agricultural_intelligence_db...');
  let found = 0;
  for (const c of cols) {
    const docs = await db.collection(c.name).find({}).toArray();
    for (const d of docs) {
      const s = JSON.stringify(d).toLowerCase();
      for (const t of terms) {
        if (s.includes(t)) {
          found++;
          console.log(`[FOUND in ${c.name}] term "${t}":`, JSON.stringify(d).substring(0, 300));
        }
      }
    }
  }
  console.log('Search complete. Total matches:', found);
  await mongoose.disconnect();
}
search().catch(console.error);

