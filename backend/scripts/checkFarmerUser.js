require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');

const setupFarmer = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
        console.log('MongoDB connected');

        const farmerEmail = 'farmer@agrisystem.com';
        let farmer = await User.findOne({ email: farmerEmail });
        if (!farmer) {
            farmer = new User({
                name: 'Tamilkumaran',
                email: farmerEmail,
                password: 'farmerpassword123',
                role: 'Farmer'
            });
            await farmer.save();
            console.log('Created farmer account:', farmerEmail);
        } else {
            console.log('Farmer account already exists:', farmerEmail);
        }

        const count = await User.countDocuments();
        console.log('Total users in database:', count);
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
};

setupFarmer();
