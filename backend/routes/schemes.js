const express = require('express');
const router = express.Router();
const Scheme = require('../models/Scheme');
const { logActivity } = require('../utils/activityLogger');

// GET all schemes (with optional query filters for category and governmentLevel)
router.get('/', async (req, res) => {
    try {
        const { category, governmentLevel } = req.query;
        let filter = {};
        
        if (category) filter.category = category;
        if (governmentLevel) filter.governmentLevel = governmentLevel;

        const schemes = await Scheme.find(filter).sort({ createdAt: -1 });

        logActivity(req, {
            module: 'Govt Schemes',
            action: `Browsed Government Schemes (${category || 'All Categories'})`,
            status: 'Success',
            details: { category, count: schemes.length }
        });

        res.status(200).json({ success: true, count: schemes.length, data: schemes });
    } catch (error) {
        console.error("Error fetching schemes:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// GET single scheme by ID
router.get('/:id', async (req, res) => {
    try {
        const scheme = await Scheme.findById(req.params.id);
        if (!scheme) {
            return res.status(404).json({ success: false, message: "Scheme not found" });
        }
        res.status(200).json({ success: true, data: scheme });
    } catch (error) {
        console.error("Error fetching scheme by ID:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

module.exports = router;