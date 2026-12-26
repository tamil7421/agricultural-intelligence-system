const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
    productName: { type: String, required: true },
    productNameTa: { type: String },
    brand: { type: String, default: 'Standard Agronomic' },
    category: { type: String, default: 'Fertilizers' },
    productType: { type: String, default: 'Fertilizer' },
    crop: { type: String, default: 'All Crops' },
    purpose: { type: String },
    purposeTa: { type: String },
    description: { type: String },
    descriptionTa: { type: String },
    price: { type: String, default: '₹500' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    usageInformation: { type: String },
    usageInformationTa: { type: String },
    productUrl: { type: String },
    purchaseUrl: { type: String },
    stock: { type: String, default: 'In Stock' },
    rating: { type: Number, default: 4.8 },
    reviewsCount: { type: String, default: '1.2k' },
    specifications: { type: String },
    precautions: { type: String },
    supplier: { type: String }
}, { timestamps: true, strict: false });

module.exports = mongoose.models.Product || mongoose.model('Product', ProductSchema);

