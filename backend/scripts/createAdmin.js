require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
        console.log('✅ Connected to MongoDB');

        const adminEmail = 'admin@agrisystem.com';
        
        const existingAdmin = await User.findOne({ email: adminEmail });
        if (existingAdmin) {
            console.log('⚠️ Admin user already exists:', adminEmail);
            process.exit(0);
        }

        const adminUser = new User({
            name: 'System Administrator',
            email: adminEmail,
            password: 'adminpassword123', 
            role: 'Admin'
        });

        await adminUser.save();
        console.log('✅ Admin account created securely!');
        console.log('-----------------------------------');
        console.log(`Email:    ${adminEmail}`);
        console.log(`Password: adminpassword123`);
        console.log(`Role:     ${adminUser.role}`);
        console.log('-----------------------------------');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating admin:', error);
        process.exit(1);
    }
};

createAdmin();