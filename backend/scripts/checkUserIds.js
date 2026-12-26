const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

async function checkUserIds() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
  
  const detWithUser = await mongoose.connection.db.collection('detections').countDocuments({ userId: { $exists: true, $ne: null } });
  const cropWithUser = await mongoose.connection.db.collection('croprecommendations').countDocuments({ userId: { $exists: true, $ne: null } });
  const fertWithUser = await mongoose.connection.db.collection('fertilizerrecommendations').countDocuments({ userId: { $exists: true, $ne: null } });
  const reportsWithUser = await mongoose.connection.db.collection('reports').countDocuments({ userId: { $exists: true, $ne: null } });

  console.log({
    detWithUser,
    cropWithUser,
    fertWithUser,
    reportsWithUser
  });

  await mongoose.connection.close();
}

checkUserIds();
