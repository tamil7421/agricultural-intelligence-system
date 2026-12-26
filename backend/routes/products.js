const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const Product = require('../models/Product');
const { logActivity } = require('../utils/activityLogger');

// GET /api/products
router.get('/', async (req, res) => {
    try {
        const { crop, disease, fertilizer, category, brand, search, sort } = req.query;
        let allProducts = [];

        // 1. Try to fetch from MongoDB Product collection
        try {
            const dbProducts = await Product.find({ status: { $ne: 'Inactive' } }).lean();
            if (dbProducts && dbProducts.length > 0) {
                allProducts = dbProducts;
            }
        } catch (dbErr) {
            console.warn('MongoDB products fetch fallback to JSON:', dbErr.message);
        }

        // 2. Fallback to productsData.json if MongoDB is empty or unready
        if (!allProducts || allProducts.length === 0) {
            const dataPath = path.join(__dirname, '../data/productsData.json');
            if (fs.existsSync(dataPath)) {
                allProducts = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
            }
        }

        // 3. Filter matching logic (backward compatible with crop, disease, fertilizer params)
        let filtered = allProducts.filter(product => {
            const prodName = (product.productName || '').toLowerCase();
            const prodCrop = (product.crop || '').toLowerCase();
            const prodCategory = (product.category || product.productType || '').toLowerCase();
            const prodBrand = (product.brand || '').toLowerCase();
            const prodPurpose = (product.purpose || '').toLowerCase();
            const prodDesc = (product.description || '').toLowerCase();

            // Search query filter
            if (search) {
                const q = search.trim().toLowerCase();
                const matches = prodName.includes(q) || prodCrop.includes(q) || prodCategory.includes(q) ||
                                prodBrand.includes(q) || prodPurpose.includes(q) || prodDesc.includes(q);
                if (!matches) return false;
            }

            // Category filter
            if (category && category !== 'all') {
                const catLower = category.toLowerCase();
                if (!prodCategory.includes(catLower)) return false;
            }

            // Brand filter
            if (brand && brand !== 'all') {
                if (!prodBrand.includes(brand.toLowerCase())) return false;
            }

            // Crop filter
            if (crop && crop !== 'all') {
                const qCrop = crop.toLowerCase();
                const cropMatch = prodCrop.includes(qCrop) || prodCrop === 'all crops' || prodCrop.includes('all');
                if (!cropMatch) return false;
            }

            // Disease / Purpose matching (from diagnosis integration)
            if (disease) {
                const qDis = disease.toLowerCase();
                if (!prodPurpose.includes(qDis) && !prodDesc.includes(qDis)) {
                    return false;
                }
            }

            // Fertilizer matching (from fertilizer plan integration)
            if (fertilizer) {
                const qFert = fertilizer.toLowerCase();
                if (!prodName.includes(qFert) && !prodPurpose.includes(qFert)) {
                    return false;
                }
            }

            return true;
        });

        // 4. Sorting logic
        if (sort === 'name_asc') {
            filtered.sort((a, b) => (a.productName || '').localeCompare(b.productName || ''));
        } else if (sort === 'price_asc') {
            const getPriceNum = p => parseInt(String(p.price || '0').replace(/[^0-9]/g, '')) || 0;
            filtered.sort((a, b) => getPriceNum(a) - getPriceNum(b));
        } else if (sort === 'price_desc') {
            const getPriceNum = p => parseInt(String(p.price || '0').replace(/[^0-9]/g, '')) || 0;
            filtered.sort((a, b) => getPriceNum(b) - getPriceNum(a));
        }

        logActivity(req, {
            module: 'Product Recommendation',
            action: `Browsed Recommended Agricultural Products (${category || 'All Categories'})`,
            status: 'Success',
            details: { category, brand, count: filtered.length }
        });

        res.json({
            success: true,
            products: filtered
        });
    } catch (error) {
        console.error("Error fetching recommended products:", error);
        res.status(500).json({ success: false, message: "Server error processing product recommendations." });
    }
});

module.exports = router;
