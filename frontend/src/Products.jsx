import { useState, useMemo, useEffect, useCallback } from 'react';
import { resolveProductImage } from './utils/productImageRegistry';
import './Products.css';
import { API_BASE_URL } from './config/apiConfig';

// -----------------------------------------------------------------------------
// The Five Visual Category Cards Definition (100% Matching Reference Design)
// -----------------------------------------------------------------------------
const FARMER_CATEGORY_CARDS = [
    {
        id: 'fertilizer',
        name: 'Fertilizers',
        nameTa: 'உரங்கள்',
        imgSrc: '/products/cat_fertilizers.png',
        bgGradient: 'linear-gradient(135deg, #EAF8EE 0%, #DCF6E2 100%)',
        borderColor: '#A3E6B4',
        textColor: '#166534',
        btnBg: '#16A34A',
        activeRing: '#15803D'
    },
    {
        id: 'pesticide',
        name: 'Pesticides',
        nameTa: 'பூச்சிக்கொல்லிகள்',
        imgSrc: '/products/cat_pesticides.png',
        bgGradient: 'linear-gradient(135deg, #E8F9FD 0%, #D4F4FA 100%)',
        borderColor: '#99E4F4',
        textColor: '#0369A1',
        btnBg: '#0284C7',
        activeRing: '#0284C7'
    },
    {
        id: 'organic',
        name: 'Organic Products',
        nameTa: 'இயற்கை பொருட்கள்',
        imgSrc: '/products/cat_organic.png',
        bgGradient: 'linear-gradient(135deg, #FEF5EA 0%, #FEE8D0 100%)',
        borderColor: '#FDC692',
        textColor: '#C2410C',
        btnBg: '#EA580C',
        activeRing: '#EA580C'
    },
    {
        id: 'soil',
        name: 'Soil Enhancers',
        nameTa: 'மண் வளமூட்டிகள்',
        imgSrc: '/products/cat_soil.png',
        bgGradient: 'linear-gradient(135deg, #FBF0E8 0%, #F4DEC9 100%)',
        borderColor: '#DEBA9F',
        textColor: '#7C2D12',
        btnBg: '#854D0E',
        activeRing: '#854D0E'
    },
    {
        id: 'growth',
        name: 'Growth Promoters',
        nameTa: 'வளர்ச்சி ஊக்குவிப்பிகள்',
        imgSrc: '/products/cat_growth.png',
        bgGradient: 'linear-gradient(135deg, #F8F0FE 0%, #EFE1FD 100%)',
        borderColor: '#DDB8FA',
        textColor: '#6B21A8',
        btnBg: '#9333EA',
        activeRing: '#9333EA'
    }
];

const CATEGORY_BANNERS = {
    fertilizer: {
        id: 'fertilizer',
        titleEn: 'Fertilizers',
        titleTa: 'உரங்கள்',
        subtitleEn: 'Precision NPK, nitrogen, phosphorus, and potassium nutrition for optimal crop growth.',
        subtitleTa: 'சிறந்த பயிர் வளர்ச்சிக்கான துல்லியமான NPK, தழை, மணி மற்றும் சாம்பல் சத்து உரங்கள்.',
        bgImage: '/fertilizer_banner_bg.jpg',
        iconSrc: '/products/cat_fertilizers.png',
        accentColor: '#4ade80'
    },
    pesticide: {
        id: 'pesticide',
        titleEn: 'Pesticides',
        titleTa: 'பூச்சிக்கொல்லிகள்',
        subtitleEn: 'Targeted crop protection against fungal, bacterial, and insect threats.',
        subtitleTa: 'பூஞ்சை, பாக்டீரியா மற்றும் பூச்சித் தாக்குதல்களிலிருந்து பயிர்களைப் பாதுகாக்கும் தீர்வுகள்.',
        bgImage: '/crop_disease_banner_leaf.jpg',
        iconSrc: '/products/cat_pesticides.png',
        accentColor: '#38bdf8'
    },
    organic: {
        id: 'organic',
        titleEn: 'Organic Products',
        titleTa: 'இயற்கை பொருட்கள்',
        subtitleEn: 'Natural bio-inputs, neem extracts, and eco-friendly farming essentials.',
        subtitleTa: 'இயற்கை உயிரி உள்ளீடுகள், வேப்பம் சாறு மற்றும் சுற்றுச்சூழல் நட்பு வேளாண் பொருட்கள்.',
        bgImage: '/farmer_bg_green.jpg',
        iconSrc: '/products/cat_organic.png',
        accentColor: '#fb923c'
    },
    soil: {
        id: 'soil',
        titleEn: 'Soil Enhancers',
        titleTa: 'மண் வளமூட்டிகள்',
        subtitleEn: 'Improve soil structure, microbial activity, moisture retention, and fertility.',
        subtitleTa: 'மண் அமைப்பு, நுண்ணுயிர் செயல்பாடு, ஈரப்பதம் மற்றும் மண் வளத்தை மேம்படுத்தும் பொருட்கள்.',
        bgImage: '/crop_recommendation_seedling_hero.jpg',
        iconSrc: '/products/cat_soil.png',
        accentColor: '#fbbf24'
    },
    growth: {
        id: 'growth',
        titleEn: 'Growth Promoters',
        titleTa: 'வளர்ச்சி ஊக்குவிப்பிகள்',
        subtitleEn: 'Boost flowering, root vigor, stress tolerance, and overall harvest yield.',
        subtitleTa: 'பூக்கும் திறன், வேர் வளர்ச்சி, அழுத்த எதிர்ப்பு மற்றும் மொத்த மகசூலை அதிகரிக்கும் ஊக்கிகள்.',
        bgImage: '/farmer_sunrise_banner.jpg',
        iconSrc: '/products/cat_growth.png',
        accentColor: '#c084fc'
    }
};

function matchesProductCategory(prod, catId) {
    if (!catId || catId === 'all') return true;
    const prodType = (prod.productType || prod.category || '').toLowerCase();
    const prodCategory = (prod.category || '').toLowerCase();
    const prodName = (prod.productName || '').toLowerCase();
    const prodDesc = (prod.description || '').toLowerCase();
    const prodPurpose = (prod.purpose || '').toLowerCase();

    if (catId === 'fertilizer') {
        return prodType.includes('fertilizer') || prodCategory.includes('fertilizer');
    }
    if (catId === 'pesticide') {
        return prodType.includes('pesticide') || prodCategory.includes('pesticide') || prodName.includes('fungicide') || prodName.includes('neem');
    }
    if (catId === 'organic') {
        return prodCategory.includes('organic') || prodName.includes('organic') || prodName.includes('vermicompost') || prodDesc.includes('organic') || prodType.includes('organic');
    }
    if (catId === 'soil') {
        return prodCategory.includes('soil') || prodName.includes('trichoderma') || prodDesc.includes('soil') || prodPurpose.includes('soil') || prodType.includes('soil');
    }
    if (catId === 'growth') {
        return prodCategory.includes('growth') || prodName.includes('seaweed') || prodDesc.includes('growth') || prodPurpose.includes('growth') || prodType.includes('growth') || prodType.includes('promoter');
    }
    return true;
}

const Products = ({ 
    lang = 'en', 
    products: initialProducts, 
    productsLoading: initialLoading = false, 
    productsError: initialError = false, 
    result = null, 
    cropResult = null,
    fertResult = null,
    selectedCategory: propSelectedCategory,
    onSelectCategory: propOnSelectCategory,
    sortBy: propSortBy,
    onSortChange: propOnSortChange
}) => {
    // -------------------------------------------------------------------------
    // 1. ROLE DETERMINATION (Farmer vs Admin)
    // -------------------------------------------------------------------------
    const userRole = (typeof localStorage !== 'undefined' ? localStorage.getItem('role') : '') || 'Farmer';
    const pathname = (typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '');
    const isAdmin = userRole === 'Admin' || pathname.includes('/admin');

    // -------------------------------------------------------------------------
    // 2. SHARED & FARMER STATE
    // -------------------------------------------------------------------------
    const [products, setProducts] = useState(initialProducts || []);
    const [loading, setLoading] = useState(initialProducts && initialProducts.length > 0 ? initialLoading : true);
    const [error, setError] = useState(initialError);

    // Farmer Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [localCategory, setLocalCategory] = useState('all');
    const [localSortBy, setLocalSortBy] = useState('relevant');

    const selectedCategory = propSelectedCategory !== undefined ? propSelectedCategory : localCategory;
    const setSelectedCategory = propOnSelectCategory || setLocalCategory;
    const sortBy = propSortBy !== undefined ? propSortBy : localSortBy;
    const setSortBy = propOnSortChange || setLocalSortBy;

    // Modals
    const [selectedDetailProduct, setSelectedDetailProduct] = useState(null);

    // -------------------------------------------------------------------------
    // 3. ADMIN-SPECIFIC STATE (100% Preserved)
    // -------------------------------------------------------------------------
    const [adminAnalytics, setAdminAnalytics] = useState(null);
    const [analyticsLoading, setAnalyticsLoading] = useState(false);
    const [adminSearch, setAdminSearch] = useState('');
    const [adminCatFilter, setAdminCatFilter] = useState('all');
    const [adminStatusFilter, setAdminStatusFilter] = useState('all');
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formSubmitting, setFormSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);
    const [adminViewMode, setAdminViewMode] = useState('cards'); // 'cards' | 'table'

    const [formData, setFormData] = useState({
        productName: '',
        brand: '',
        category: 'Fertilizers',
        price: '',
        stock: 'In Stock',
        status: 'Active',
        crop: 'All Crops',
        purpose: '',
        description: '',
        specifications: '',
        usageInformation: '',
        precautions: '',
        supplier: '',
        purchaseUrl: ''
    });

    // -------------------------------------------------------------------------
    // 4. DATA FETCHING
    // -------------------------------------------------------------------------
    const fetchFarmerProducts = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const queryParams = new URLSearchParams();
            if (result && result.diseaseNameEn && result.diseaseNameEn.toLowerCase() !== 'healthy') {
                queryParams.append('crop', result.cropNameEn || 'Rice');
                queryParams.append('disease', result.diseaseNameEn);
            }
            if (fertResult && fertResult.recommendedFertilizer) {
                queryParams.append('fertilizer', fertResult.recommendedFertilizer);
            }
            const res = await fetch(`${API_BASE_URL}/api/products?${queryParams.toString()}`);
            const data = await res.json();
            if (data.success && Array.isArray(data.products)) {
                setProducts(data.products);
            } else {
                setError(true);
            }
        } catch (err) {
            console.error('Farmer products fetch failed:', err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, [result, fertResult]);

    const fetchAdminData = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) return;

        setLoading(true);
        setAnalyticsLoading(true);

        try {
            const prodRes = await fetch(`${API_BASE_URL}/api/admin/products`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const prodData = await prodRes.json();
            if (prodData.success && Array.isArray(prodData.data)) {
                setProducts(prodData.data);
            }

            const analyticsRes = await fetch(`${API_BASE_URL}/api/admin/products-analytics`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const analyticsData = await analyticsRes.json();
            if (analyticsData.success) {
                setAdminAnalytics(analyticsData.analytics);
            }
        } catch (err) {
            console.error('Admin data fetch failed:', err);
        } finally {
            setLoading(false);
            setAnalyticsLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (!active) return;
            if (isAdmin) {
                fetchAdminData();
            } else if (initialProducts && initialProducts.length > 0) {
                setProducts(initialProducts);
                setLoading(initialLoading);
                setError(initialError);
            } else {
                fetchFarmerProducts();
            }
        });
        return () => { active = false; };
    }, [isAdmin, initialProducts, initialLoading, initialError, fetchAdminData, fetchFarmerProducts]);

    // -------------------------------------------------------------------------
    // 5. ADMIN ACTIONS (Preserved)
    // -------------------------------------------------------------------------
    const openAddProductModal = () => {
        setEditingProduct(null);
        setFormData({
            productName: '',
            brand: 'IFFCO',
            category: 'Fertilizers',
            price: '₹500 / bag',
            stock: 'In Stock',
            status: 'Active',
            crop: 'All Crops',
            purpose: '',
            description: '',
            specifications: '',
            usageInformation: '',
            precautions: '',
            supplier: '',
            purchaseUrl: ''
        });
        setFormError('');
        setIsFormModalOpen(true);
    };

    const openEditProductModal = (prod) => {
        setEditingProduct(prod);
        setFormData({
            productName: prod.productName || '',
            brand: prod.brand || '',
            category: prod.category || 'Fertilizers',
            price: prod.price || '',
            stock: prod.stock || 'In Stock',
            status: prod.status || 'Active',
            crop: prod.crop || 'All Crops',
            purpose: prod.purpose || '',
            description: prod.description || '',
            specifications: prod.specifications || '',
            usageInformation: prod.usageInformation || '',
            precautions: prod.precautions || '',
            supplier: prod.supplier || '',
            purchaseUrl: prod.purchaseUrl || ''
        });
        setFormError('');
        setIsFormModalOpen(true);
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const token = localStorage.getItem('token');
        if (!token) {
            setFormError('Authentication session expired. Please log in again.');
            return;
        }

        if (!formData.productName.trim() || !formData.category || !formData.price.trim()) {
            setFormError('Product Name, Category, and Price are mandatory.');
            return;
        }

        setFormSubmitting(true);
        setFormError('');

        try {
            const url = editingProduct 
                ? `${API_BASE_URL}/api/admin/products/${editingProduct._id}`
                : `${API_BASE_URL}/api/admin/products`;
            const method = editingProduct ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            const data = await res.json();
            if (data.success) {
                setIsFormModalOpen(false);
                fetchAdminData();
            } else {
                setFormError(data.message || 'Operation failed. Please verify the input values.');
            }
        } catch (err) {
            setFormError(err.message || 'Network error occurred. Please try again.');
        } finally {
            setFormSubmitting(false);
        }
    };

    const handleToggleStatus = async (prod) => {
        const token = localStorage.getItem('token');
        if (!token) return;

        const newStatus = prod.status === 'Active' ? 'Inactive' : 'Active';
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/products/${prod._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            const data = await res.json();
            if (data.success) {
                fetchAdminData();
            }
        } catch (err) {
            console.error('Status toggle failed:', err);
        }
    };

    const handleDeleteProduct = async (id) => {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/products/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setDeleteConfirmId(null);
                fetchAdminData();
            }
        } catch (err) {
            console.error('Delete failed:', err);
        }
    };

    // -------------------------------------------------------------------------
    // 6. FILTERING & COMPUTED VALUES
    // -------------------------------------------------------------------------
    // Farmer Filtered Products
    const farmerFilteredProducts = useMemo(() => {
        if (!products || !Array.isArray(products)) return [];

        return products.filter(prod => {
            const prodDesc = (prod.description || '').toLowerCase();
            const prodPurpose = (prod.purpose || '').toLowerCase();

            // Category Filter
            if (!matchesProductCategory(prod, selectedCategory)) {
                return false;
            }

            // Search query
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const nameEn = (prod.productName || '').toLowerCase();
                const nameTa = (prod.productNameTa || '').toLowerCase();
                const brand = (prod.brand || '').toLowerCase();
                const cat = (prod.category || '').toLowerCase();
                const match = nameEn.includes(q) || nameTa.includes(q) || brand.includes(q) || cat.includes(q) || prodPurpose.includes(q) || prodDesc.includes(q);
                if (!match) return false;
            }

            return true;
        }).sort((a, b) => {
            if (sortBy === 'name_asc') {
                return (a.productName || '').localeCompare(b.productName || '');
            }
            if (sortBy === 'price_asc') {
                const pA = parseInt(String(a.price || '0').replace(/[^0-9]/g, '')) || 0;
                const pB = parseInt(String(b.price || '0').replace(/[^0-9]/g, '')) || 0;
                return pA - pB;
            }
            if (sortBy === 'price_desc') {
                const pA = parseInt(String(a.price || '0').replace(/[^0-9]/g, '')) || 0;
                const pB = parseInt(String(b.price || '0').replace(/[^0-9]/g, '')) || 0;
                return pB - pA;
            }
            if (sortBy === 'rating') {
                return (b.rating || 0) - (a.rating || 0);
            }
            return 0;
        });
    }, [products, selectedCategory, searchQuery, sortBy]);

    // Admin Filtered Products
    const adminFilteredProducts = useMemo(() => {
        if (!products || !Array.isArray(products)) return [];

        return products.filter(prod => {
            if (prod.isFarmerOnly) return false;
            if (adminCatFilter !== 'all' && (prod.category || '').toLowerCase() !== adminCatFilter.toLowerCase()) {
                return false;
            }
            if (adminStatusFilter !== 'all' && (prod.status || 'Active').toLowerCase() !== adminStatusFilter.toLowerCase()) {
                return false;
            }
            if (adminSearch.trim()) {
                const q = adminSearch.toLowerCase().trim();
                const name = (prod.productName || '').toLowerCase();
                const brand = (prod.brand || '').toLowerCase();
                const category = (prod.category || '').toLowerCase();
                const supplier = (prod.supplier || '').toLowerCase();
                if (!name.includes(q) && !brand.includes(q) && !category.includes(q) && !supplier.includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [products, adminCatFilter, adminStatusFilter, adminSearch]);

    // Admin Reference Cards Filtered & Sorted Products (Live MongoDB Data)
    const adminProductsList = useMemo(() => {
        if (!products || !Array.isArray(products)) return [];

        let list = products.filter(prod => {
            if (prod.isFarmerOnly) return false;
            const prodName = (prod.productName || prod.name || '').toLowerCase();
            const prodType = (prod.category || prod.productType || '').toLowerCase();
            const prodDesc = (prod.description || '').toLowerCase();
            const prodPurpose = (prod.purpose || '').toLowerCase();
            const prodBrand = (prod.brand || prod.supplier || '').toLowerCase();

            // Category Filter
            if (selectedCategory === 'fertilizer' && !prodType.includes('fertilizer') && !prodName.includes('urea') && !prodName.includes('dap') && !prodName.includes('mop') && !prodName.includes('npk')) return false;
            if (selectedCategory === 'pesticide' && !prodType.includes('pesticide') && !prodName.includes('fungicide') && !prodType.includes('fungicide') && !prodName.includes('insecticide')) return false;
            if (selectedCategory === 'organic') {
                const isOrg = prodName.includes('organic') || prodName.includes('neem') || prodDesc.includes('organic') || prodType.includes('organic');
                if (!isOrg) return false;
            }
            if (selectedCategory === 'soil') {
                const isSoil = prodDesc.includes('soil') || prodPurpose.includes('soil') || prodPurpose.includes('deficiency') || prodType.includes('fertilizer') || prodType.includes('soil');
                if (!isSoil) return false;
            }
            if (selectedCategory === 'growth') {
                const isGrowth = prodDesc.includes('growth') || prodPurpose.includes('yield') || prodPurpose.includes('vegetative') || prodType.includes('fertilizer') || prodName.includes('promoter');
                if (!isGrowth) return false;
            }

            // Search query
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const match = prodName.includes(q) || prodBrand.includes(q) || prodType.includes(q) || prodPurpose.includes(q) || prodDesc.includes(q);
                if (!match) return false;
            }

            return true;
        });

        // Price parser helper
        const parsePrice = (p) => {
            if (typeof p === 'number') return p;
            if (!p) return 0;
            const match = String(p).replace(/,/g, '').match(/\d+(\.\d+)?/);
            return match ? parseFloat(match[0]) : 0;
        };

        if (sortBy === 'price_asc') {
            list = [...list].sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
        } else if (sortBy === 'price_desc') {
            list = [...list].sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
        } else if (sortBy === 'recent') {
            list = [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        } else if (sortBy === 'name_asc') {
            list = [...list].sort((a, b) => (a.productName || a.name || '').localeCompare(b.productName || b.name || ''));
        }

        return list;
    }, [products, selectedCategory, searchQuery, sortBy]);

    // Image Resolver
    const getProductImageMeta = (prod) => {
        const resolved = resolveProductImage(prod.productName || prod.productNameTa);
        if (resolved && resolved.imageSrc) {
            return {
                src: resolved.imageSrc,
                alt: lang === 'ta' ? (resolved.altTa || prod.productName) : (resolved.alt || prod.productName),
                source: resolved.source,
                license: resolved.license
            };
        }
        if (prod.image || prod.imageUrl) {
            return {
                src: prod.image || prod.imageUrl,
                alt: prod.productName,
                source: 'Verified Agricultural Catalog',
                license: 'Verified Commercial Product'
            };
        }
        return {
            src: '/products/cat_fertilizers.png',
            alt: prod.productName,
            source: 'Catalog Standard Spec',
            license: 'Agricultural Reference'
        };
    };

    // -------------------------------------------------------------------------
    // 7. RENDER: ADMIN DASHBOARD VIEW (Matching Uploaded Reference Design)
    // -------------------------------------------------------------------------
    if (isAdmin) {
        return (
            <div className="farmer-products-root admin-products-root" style={{ maxWidth: '1440px', margin: '0 auto', width: '100%', padding: '0 12px 40px 12px' }}>
                {/* ============================================================= */}
                {/* 1. TOP AGRICULTURAL BRANDING BANNER (Exact Reference Match)  */}
                {/* ============================================================= */}
                <div className="prod-top-hero-banner" style={{
                    padding: 0,
                    minHeight: 'auto',
                    lineHeight: 0,
                    borderRadius: '20px',
                    overflow: 'hidden',
                    border: '1.5px solid #DCE7DD',
                    boxShadow: '0 4px 20px rgba(18, 53, 42, 0.05)',
                    marginBottom: '18px'
                }}>
                    <img 
                        src="/products_hero_banner.png" 
                        alt="Agricultural Intelligence System - Smart Farming | Better Tomorrow" 
                        style={{
                            width: '100%',
                            height: 'auto',
                            display: 'block',
                            objectFit: 'cover'
                        }}
                        onError={(e) => {
                            e.currentTarget.parentElement.style.padding = '14px 28px';
                            e.currentTarget.parentElement.innerHTML = `
                                <div style="display:flex;align-items:center;gap:16px;">
                                    <div style="width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#15803D,#0D5C2C);display:flex;align-items:center;justify-content:center;font-size:28px;">🍃</div>
                                    <div>
                                        <h2 style="margin:0;font-size:22px;font-weight:900;color:#0F4C3A;">Agricultural Intelligence System</h2>
                                        <p style="margin:3px 0 0 0;font-size:13.5px;color:#52796F;font-weight:600;">Smart Farming | Better Tomorrow</p>
                                    </div>
                                </div>
                            `;
                        }}
                    />
                </div>

                {/* ============================================================= */}
                {/* 2. MAIN PRODUCT RECOMMENDATION CARD CONTAINER                */}
                {/* ============================================================= */}
                <div className="prod-main-section-card">
                    {/* Decorative Translucent Green Leaf Accent */}
                    <div className="prod-card-corner-decor">🍃</div>

                    {/* Header Row: Title & Subtitle (Left) + Search & Category Dropdown (Right) */}
                    <div className="prod-header-row">
                        {/* Left: Circular Shopping Cart Icon + Heading + Subtitle */}
                        <div className="prod-header-title-group">
                            <div className="prod-header-cart-icon">
                                <img 
                                    src="/products/product_cart_icon.png" 
                                    alt="Shopping Cart" 
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        e.currentTarget.parentElement.innerHTML = '<span style="font-size:22px">🛒</span>';
                                    }}
                                />
                            </div>
                            <div>
                                <h1 className="prod-header-title-text">
                                    Product <span className="prod-header-title-highlight">Recommendation</span>
                                </h1>
                                <p className="prod-header-subtitle-text">
                                    Get the right products for healthier crops and higher yields
                                </p>
                            </div>
                        </div>

                        {/* Right: Search Bar + Category Dropdown */}
                        <div className="prod-header-controls">
                            {/* Product search field */}
                            <div className="prod-search-box">
                                <span style={{
                                    position: 'absolute',
                                    left: '14px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    color: '#059669',
                                    fontSize: '15px',
                                    pointerEvents: 'none'
                                }}>
                                    🔍
                                </span>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search products, nutrients, or crops..."
                                    className="prod-search-input"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        style={{
                                            position: 'absolute',
                                            right: '10px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'none',
                                            border: 'none',
                                            color: '#94A3B8',
                                            cursor: 'pointer',
                                            fontSize: '13px'
                                        }}
                                        title="Clear Search"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>

                            {/* Category dropdown with All Categories */}
                            <div className="prod-category-dropdown-wrapper">
                                <select
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    className="prod-category-select"
                                >
                                    <option value="all">All Categories</option>
                                    <option value="fertilizer">Fertilizers</option>
                                    <option value="pesticide">Pesticides</option>
                                    <option value="organic">Organic Products</option>
                                    <option value="soil">Soil Enhancers</option>
                                    <option value="growth">Growth Promoters</option>
                                </select>
                                <span style={{
                                    position: 'absolute',
                                    left: '11px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    pointerEvents: 'none',
                                    fontSize: '13px',
                                    color: '#059669',
                                    fontWeight: '900'
                                }}>
                                    ⊞
                                </span>
                                <span style={{
                                    position: 'absolute',
                                    right: '11px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    pointerEvents: 'none',
                                    fontSize: '10px',
                                    color: '#64748B'
                                }}>
                                    ▼
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* 3. FIVE CATEGORY CARDS GRID */}
                    <div className="cat-cards-grid">
                        {FARMER_CATEGORY_CARDS.map((cat) => {
                            const isSelected = selectedCategory === cat.id;
                            return (
                                <div
                                    key={cat.id}
                                    className="category-card-pill"
                                    onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
                                    style={{
                                        background: cat.bgGradient,
                                        border: isSelected ? `2.5px solid ${cat.activeRing}` : `1.5px solid ${cat.borderColor}`,
                                        boxShadow: isSelected 
                                            ? `0 6px 18px rgba(0, 0, 0, 0.12), 0 0 0 3px ${cat.borderColor}` 
                                            : '0 2px 8px rgba(0, 0, 0, 0.03)',
                                        transform: isSelected ? 'translateY(-2px)' : 'none'
                                    }}
                                >
                                    {/* Left: Category Illustration + Name */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                        <div className="cat-card-thumb-wrap">
                                            <img 
                                                src={cat.imgSrc} 
                                                alt={cat.name} 
                                                className="cat-card-thumb" 
                                            />
                                        </div>
                                        <span className="cat-card-label" style={{ color: cat.textColor }}>
                                            {cat.name}
                                        </span>
                                    </div>

                                    {/* Right: Circular Arrow Button */}
                                    <div 
                                        className="cat-circle-arrow"
                                        style={{ background: cat.btnBg }}
                                    >
                                        ›
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* 4. SORTING ROW & ADMIN ACTION CONTROLS */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', paddingTop: '4px' }}>
                        <div className="prod-sort-row">
                            <span className="prod-sort-label">Sort by:</span>
                            <div style={{ position: 'relative' }}>
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="prod-sort-select"
                                >
                                    <option value="relevant">Most Relevant</option>
                                    <option value="price_asc">Price: Low to High</option>
                                    <option value="price_desc">Price: High to Low</option>
                                    <option value="recent">Recently Added</option>
                                    <option value="name_asc">Name: A–Z</option>
                                </select>
                                <span style={{
                                    position: 'absolute',
                                    right: '10px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    pointerEvents: 'none',
                                    fontSize: '9px',
                                    color: '#64748B'
                                }}>
                                    ▼
                                </span>
                            </div>

                            <span style={{ fontSize: '12.5px', color: '#64748b', marginLeft: '6px', fontWeight: '600' }}>
                                Showing {adminProductsList.length} of {products.length} products
                            </span>
                        </div>

                        {/* Admin Action Buttons & View Mode Toggle */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: '10px', padding: '3px', border: '1px solid #e2e8f0' }}>
                                <button
                                    type="button"
                                    onClick={() => setAdminViewMode('cards')}
                                    style={{
                                        border: 'none',
                                        background: adminViewMode === 'cards' ? '#ffffff' : 'transparent',
                                        color: adminViewMode === 'cards' ? '#047857' : '#64748b',
                                        fontWeight: '700',
                                        fontSize: '12px',
                                        padding: '5px 12px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        boxShadow: adminViewMode === 'cards' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                    }}
                                >
                                    Cards View
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAdminViewMode('table')}
                                    style={{
                                        border: 'none',
                                        background: adminViewMode === 'table' ? '#ffffff' : 'transparent',
                                        color: adminViewMode === 'table' ? '#047857' : '#64748b',
                                        fontWeight: '700',
                                        fontSize: '12px',
                                        padding: '5px 12px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        boxShadow: adminViewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                    }}
                                >
                                    Management Table
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={openAddProductModal}
                                style={{
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '10px',
                                    padding: '8px 16px',
                                    fontSize: '12.5px',
                                    fontWeight: '800',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                                }}
                            >
                                <span>+</span>
                                <span>Add New Product</span>
                            </button>

                            <button
                                type="button"
                                onClick={fetchAdminData}
                                style={{
                                    background: '#ffffff',
                                    color: '#065f46',
                                    border: '1.5px solid #a7f3d0',
                                    borderRadius: '10px',
                                    padding: '8px 14px',
                                    fontSize: '12.5px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                                title="Refresh Catalog from MongoDB"
                            >
                                <span>🔄</span>
                                <span>Refresh</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* ============================================================= */}
                {/* 5. VIEW A: REAL MONGODB PRODUCTS CARDS GRID                   */}
                {/* ============================================================= */}
                {adminViewMode === 'cards' && (
                    loading ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#047857' }}>
                            <div style={{ fontSize: '32px', marginBottom: '12px' }}>🌾</div>
                            <strong style={{ fontSize: '16px' }}>Loading verified agricultural recommendations from MongoDB...</strong>
                        </div>
                    ) : adminProductsList.length === 0 ? (
                        <div style={{
                            textAlign: 'center',
                            padding: '60px 20px',
                            background: '#ffffff',
                            borderRadius: '18px',
                            border: '1.5px solid #dcfce7',
                            boxShadow: 'var(--ag-shadow-sm)'
                        }}>
                            <div style={{ fontSize: '40px', marginBottom: '10px' }}>📦</div>
                            <strong style={{ fontSize: '17px', color: '#064e3b' }}>No matching agricultural products found</strong>
                            <p style={{ margin: '6px auto 16px auto', fontSize: '13.5px', color: '#64748b', maxWidth: '440px' }}>
                                No products match your search or category filter. Try clearing filters.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedCategory('all');
                                    setSearchQuery('');
                                    setSortBy('relevant');
                                }}
                                style={{
                                    background: '#047857',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '9px 18px',
                                    borderRadius: '10px',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        <div className="prod-cards-grid">
                            {adminProductsList.map((prod) => {
                                const imgMeta = getProductImageMeta(prod);
                                return (
                                    <div key={prod._id || prod.id} className="prod-card" style={{ display: 'flex', flexDirection: 'column' }}>
                                        <div className="prod-card-img-wrapper" style={{ height: '180px', position: 'relative' }}>
                                            <img 
                                                src={imgMeta.src} 
                                                alt={imgMeta.alt} 
                                                className="prod-card-img"
                                                onError={(e) => { e.currentTarget.src = '/products/cat_fertilizers.png'; }}
                                            />
                                            <span className="prod-badge-ai" style={{ background: '#065f46' }}>
                                                {prod.category || 'Agricultural Product'}
                                            </span>
                                            <span 
                                                className="prod-badge-stock"
                                                style={{
                                                    background: prod.stock === 'Out of Stock' ? '#fef2f2' : 'rgba(255, 255, 255, 0.95)',
                                                    color: prod.stock === 'Out of Stock' ? '#dc2626' : '#15803d'
                                                }}
                                            >
                                                ● {prod.stock || 'In Stock'}
                                            </span>
                                        </div>

                                        <div className="prod-card-body" style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                                <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#047857', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '6px' }}>
                                                    {prod.brand || 'Verified Brand'}
                                                </span>
                                                <span style={{ fontSize: '11px', fontWeight: '700', color: prod.status === 'Inactive' ? '#dc2626' : '#15803d' }}>
                                                    ● {prod.status || 'Active'}
                                                </span>
                                            </div>

                                            <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: '800', color: '#0f172a', lineHeight: 1.3 }}>
                                                {prod.productName || prod.name}
                                            </h3>

                                            <div style={{ fontSize: '17px', fontWeight: '900', color: '#047857', marginBottom: '8px' }}>
                                                {prod.price}
                                            </div>

                                            <p style={{ margin: '0 0 14px 0', fontSize: '12.5px', color: '#64748b', lineHeight: 1.45, flex: 1 }}>
                                                {prod.purpose || prod.description || 'Verified agricultural supply for soil health and crop productivity.'}
                                            </p>

                                            {/* Admin Action Buttons */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', marginTop: 'auto' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedDetailProduct(prod)}
                                                    style={{
                                                        flex: 1,
                                                        padding: '7px 10px',
                                                        background: '#f8fafc',
                                                        border: '1.5px solid #cbd5e1',
                                                        borderRadius: '8px',
                                                        fontSize: '12px',
                                                        fontWeight: '700',
                                                        color: '#334155',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    Details
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditProductModal(prod)}
                                                    style={{
                                                        padding: '7px 12px',
                                                        background: '#eff6ff',
                                                        border: '1.5px solid #bfdbfe',
                                                        borderRadius: '8px',
                                                        fontSize: '12px',
                                                        fontWeight: '700',
                                                        color: '#1d4ed8',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                    title="Edit Product"
                                                >
                                                    <span>✏️</span>
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(prod)}
                                                    style={{
                                                        padding: '7px 10px',
                                                        background: prod.status === 'Inactive' ? '#f0fdf4' : '#fffbeb',
                                                        border: prod.status === 'Inactive' ? '1.5px solid #bbf7d0' : '1.5px solid #fef3c7',
                                                        borderRadius: '8px',
                                                        fontSize: '11px',
                                                        fontWeight: '700',
                                                        color: prod.status === 'Inactive' ? '#16a34a' : '#d97706',
                                                        cursor: 'pointer'
                                                    }}
                                                    title="Toggle Status (Active / Inactive)"
                                                >
                                                    {prod.status === 'Inactive' ? 'Activate' : 'Pause'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteConfirmId(prod._id)}
                                                    style={{
                                                        padding: '7px 10px',
                                                        background: '#fef2f2',
                                                        border: '1.5px solid #fecaca',
                                                        borderRadius: '8px',
                                                        fontSize: '12px',
                                                        fontWeight: '700',
                                                        color: '#dc2626',
                                                        cursor: 'pointer'
                                                    }}
                                                    title="Delete Product"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                )}

                {/* ============================================================= */}
                {/* 5B. VIEW B: PRODUCT MANAGEMENT TABLE                          */}
                {/* ============================================================= */}
                {adminViewMode === 'table' && (
                    <div className="admin-table-container">
                        <div className="admin-table-header">
                            <div>
                                <h2 className="admin-table-title">Product Catalog Inventory Management</h2>
                                <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                                    Live MongoDB catalog of fertilizers, pesticides, and soil enhancers.
                                </p>
                            </div>
                            <div className="admin-table-actions">
                                <div className="admin-search-wrap">
                                    <input 
                                        type="text" 
                                        placeholder="Search catalog by name, brand, category..."
                                        value={adminSearch}
                                        onChange={(e) => setAdminSearch(e.target.value)}
                                        className="admin-search-input"
                                    />
                                    {adminSearch && (
                                        <button type="button" onClick={() => setAdminSearch('')} className="admin-search-clear">✕</button>
                                    )}
                                </div>
                                <select 
                                    value={adminCatFilter} 
                                    onChange={(e) => setAdminCatFilter(e.target.value)}
                                    className="admin-filter-select"
                                >
                                    <option value="all">All Categories</option>
                                    <option value="Fertilizers">Fertilizers</option>
                                    <option value="Pesticides">Pesticides</option>
                                    <option value="Organic Products">Organic Products</option>
                                </select>
                                <select 
                                    value={adminStatusFilter} 
                                    onChange={(e) => setAdminStatusFilter(e.target.value)}
                                    className="admin-filter-select"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>
                        </div>

                        <div className="admin-table-scroll">
                            <table className="admin-data-table">
                                <thead>
                                    <tr>
                                        <th>Product Name</th>
                                        <th>Brand</th>
                                        <th>Category</th>
                                        <th>Price</th>
                                        <th>Stock</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {adminFilteredProducts.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                                                No products found matching filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        adminFilteredProducts.map((prod) => (
                                            <tr key={prod._id || prod.id}>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <img 
                                                            src={getProductImageMeta(prod).src} 
                                                            alt={prod.productName} 
                                                            style={{ width: '38px', height: '38px', borderRadius: '8px', objectFit: 'cover' }} 
                                                            onError={(e) => { e.currentTarget.src = '/products/cat_fertilizers.png'; }}
                                                        />
                                                        <div>
                                                            <strong style={{ color: '#0f172a' }}>{prod.productName || prod.name}</strong>
                                                            <div style={{ fontSize: '11px', color: '#64748b' }}>{prod.purpose || 'Agricultural Supply'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>{prod.brand || 'Standard'}</td>
                                                <td>
                                                    <span className="badge-cat">{prod.category || 'Fertilizer'}</span>
                                                </td>
                                                <td style={{ fontWeight: '700', color: '#065f46' }}>{prod.price}</td>
                                                <td>
                                                    <span className={`badge-stock ${prod.stock === 'Out of Stock' ? 'out' : ''}`}>
                                                        {prod.stock || 'In Stock'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge-status ${prod.status === 'Inactive' ? 'inactive' : 'active'}`}>
                                                        ● {prod.status || 'Active'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="admin-actions-cell">
                                                        <button 
                                                            type="button" 
                                                            onClick={() => openEditProductModal(prod)}
                                                            className="admin-btn-action edit"
                                                            title="Edit Product"
                                                        >
                                                            ✏️
                                                        </button>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => handleToggleStatus(prod)}
                                                            className="admin-btn-action status"
                                                            title="Toggle Status"
                                                        >
                                                            {prod.status === 'Inactive' ? '▶' : '⏸'}
                                                        </button>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => setDeleteConfirmId(prod._id)}
                                                            className="admin-btn-action delete"
                                                            title="Delete Product"
                                                        >
                                                            🗑️
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ============================================================= */}
                {/* 6. DYNAMIC ADMIN KPI CARDS (Preserved)                        */}
                {/* ============================================================= */}
                <div style={{ marginTop: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <div>
                            <h2 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#064e3b' }}>
                                Product Recommendation Analytics & Metrics
                            </h2>
                            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
                                Real-time catalog distribution and recommendation telemetry from MongoDB.
                            </p>
                        </div>
                    </div>

                    <div className="admin-kpi-grid">
                        <div className="admin-kpi-card">
                            <div className="admin-kpi-icon" style={{ background: '#ecfdf5', color: '#047857' }}>
                                📦
                            </div>
                            <div>
                                <h3 className="admin-kpi-value">
                                    {analyticsLoading ? '...' : (adminAnalytics ? adminAnalytics.totalProducts : products.length)}
                                </h3>
                                <p className="admin-kpi-label">Total Products</p>
                            </div>
                        </div>

                        <div className="admin-kpi-card">
                            <div className="admin-kpi-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                                ✅
                            </div>
                            <div>
                                <h3 className="admin-kpi-value">
                                    {analyticsLoading ? '...' : (adminAnalytics ? adminAnalytics.activeProducts : products.filter(p => p.status !== 'Inactive').length)}
                                </h3>
                                <p className="admin-kpi-label">Active in Catalog</p>
                            </div>
                        </div>

                        <div className="admin-kpi-card">
                            <div className="admin-kpi-icon" style={{ background: '#fef2f2', color: '#dc2626' }}>
                                ⏸️
                            </div>
                            <div>
                                <h3 className="admin-kpi-value">
                                    {analyticsLoading ? '...' : (adminAnalytics ? adminAnalytics.inactiveProducts : products.filter(p => p.status === 'Inactive').length)}
                                </h3>
                                <p className="admin-kpi-label">Inactive Products</p>
                            </div>
                        </div>

                        <div className="admin-kpi-card">
                            <div className="admin-kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
                                💡
                            </div>
                            <div>
                                <h3 className="admin-kpi-value">
                                    {analyticsLoading ? '...' : (adminAnalytics ? adminAnalytics.totalRecommendations : '279')}
                                </h3>
                                <p className="admin-kpi-label">Total Recommendations</p>
                            </div>
                        </div>

                        <div className="admin-kpi-card">
                            <div className="admin-kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
                                ⭐
                            </div>
                            <div>
                                <h3 className="admin-kpi-value" style={{ fontSize: '16px', fontWeight: '800' }}>
                                    {analyticsLoading ? '...' : (adminAnalytics?.mostRecommended?.[0]?._id ? adminAnalytics.mostRecommended[0]._id.split(' ')[0] : 'Balanced NPK')}
                                </h3>
                                <p className="admin-kpi-label">Most Recommended Item</p>
                            </div>
                        </div>

                        <div className="admin-kpi-card">
                            <div className="admin-kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                                📑
                            </div>
                            <div>
                                <h3 className="admin-kpi-value">
                                    {analyticsLoading ? '...' : (adminAnalytics ? adminAnalytics.categoriesCount : 3)}
                                </h3>
                                <p className="admin-kpi-label">Active Categories</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ============================================================= */}
                {/* 7. RECENT RECOMMENDATION ACTIVITY STREAM TABLE (Preserved)    */}
                {/* ============================================================= */}
                <div className="admin-table-container" style={{ marginTop: '20px' }}>
                    <div className="admin-table-header">
                        <div>
                            <h2 className="admin-table-title">Recent Recommendation Activity Stream</h2>
                            <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                                Live audit stream of agronomic recommendations served to farmers.
                            </p>
                        </div>
                        <span style={{ fontSize: '12.5px', color: '#64748b', fontWeight: '600' }}>
                            Source: MongoDB fertilizerrecommendations
                        </span>
                    </div>

                    <div className="admin-table-scroll">
                        <table className="admin-data-table">
                            <thead>
                                <tr>
                                    <th>Date & Time</th>
                                    <th>Target Crop</th>
                                    <th>Soil Profile</th>
                                    <th>Recommended Solution</th>
                                    <th>Official Agronomic Reason</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(adminAnalytics?.recentRecommendations || []).length === 0 ? (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                                            No recent recommendations recorded in database.
                                        </td>
                                    </tr>
                                ) : (
                                    adminAnalytics.recentRecommendations.map((rec, i) => (
                                        <tr key={rec._id || i}>
                                            <td style={{ whiteSpace: 'nowrap', fontSize: '12.5px', color: '#64748b' }}>
                                                {rec.date ? new Date(rec.date).toLocaleDateString() + ' ' + new Date(rec.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                                            </td>
                                            <td>
                                                <strong style={{ color: '#065f46' }}>{rec.cropName || 'Wheat'}</strong>
                                            </td>
                                            <td>
                                                <span style={{ fontSize: '12.5px', color: '#475569' }}>
                                                    {rec.soilType || 'Black Soil'} (N:{rec.nitrogen} P:{rec.phosphorus} K:{rec.potassium})
                                                </span>
                                            </td>
                                            <td>
                                                <strong style={{ color: '#0f172a' }}>{rec.recommendedFertilizer}</strong>
                                                <div style={{ fontSize: '11.5px', color: '#64748b' }}>{rec.fertilizerType}</div>
                                            </td>
                                            <td style={{ fontSize: '12px', color: '#475569', maxWidth: '380px' }}>
                                                {rec.reasonForRecommendation ? rec.reasonForRecommendation.slice(0, 120) + '...' : 'Grounded in official TNAU guidelines.'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* ============================================================= */}
                {/* 8. MODALS (Add/Edit Product, Delete Dialog, Details Modal)    */}
                {/* ============================================================= */}
                {isFormModalOpen && (
                    <div className="prod-modal-overlay">
                        <div className="prod-modal-card" style={{ maxWidth: '640px' }}>
                            <div className="prod-modal-header">
                                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#064e3b' }}>
                                    {editingProduct ? 'Edit Agricultural Product' : 'Add New Agricultural Product'}
                                </h3>
                                <button type="button" onClick={() => setIsFormModalOpen(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px' }}>✕</button>
                            </div>
                            <form onSubmit={handleFormSubmit}>
                                <div className="prod-modal-body">
                                    {formError && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '13px' }}>{formError}</div>}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                        <div>
                                            <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Product Name *</label>
                                            <input type="text" required value={formData.productName} onChange={(e) => setFormData({ ...formData, productName: e.target.value })} placeholder="e.g. Zinc Sulphate" style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} />
                                        </div>
                                        <div>
                                            <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Brand *</label>
                                            <input type="text" required value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} placeholder="e.g. IFFCO" style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                                        <div>
                                            <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Category *</label>
                                            <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}>
                                                <option value="Fertilizers">Fertilizers</option>
                                                <option value="Pesticides">Pesticides</option>
                                                <option value="Organic Products">Organic Products</option>
                                                <option value="Soil Enhancers">Soil Enhancers</option>
                                                <option value="Growth Promoters">Growth Promoters</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Price *</label>
                                            <input type="text" required value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} placeholder="e.g. ₹500" style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} />
                                        </div>
                                        <div>
                                            <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Stock</label>
                                            <select value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}>
                                                <option value="In Stock">In Stock</option>
                                                <option value="Low Stock">Low Stock</option>
                                                <option value="Out of Stock">Out of Stock</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Agronomic Purpose</label>
                                        <input type="text" value={formData.purpose} onChange={(e) => setFormData({ ...formData, purpose: e.target.value })} placeholder="e.g. Enhances root development and nutrient absorption" style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} />
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>Description</label>
                                        <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Product description..." style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', minHeight: '60px' }} />
                                    </div>
                                </div>
                                <div className="prod-modal-footer">
                                    <button type="button" onClick={() => setIsFormModalOpen(false)} style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', cursor: 'pointer' }}>Cancel</button>
                                    <button type="submit" disabled={formSubmitting} style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#ffffff', fontWeight: '800', cursor: 'pointer' }}>{formSubmitting ? 'Saving...' : (editingProduct ? 'Update Product' : 'Create Product')}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Delete Dialog */}
                {deleteConfirmId && (
                    <div className="prod-modal-overlay">
                        <div className="prod-modal-card" style={{ maxWidth: '400px', padding: '24px', textAlign: 'center' }}>
                            <div style={{ fontSize: '40px', marginBottom: '10px' }}>⚠️</div>
                            <h3 style={{ margin: '0 0 8px 0' }}>Delete Product Record?</h3>
                            <p style={{ fontSize: '13px', color: '#64748b' }}>This action permanently removes this product from the MongoDB catalog.</p>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '16px' }}>
                                <button type="button" onClick={() => setDeleteConfirmId(null)} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Cancel</button>
                                <button type="button" onClick={() => handleDeleteProduct(deleteConfirmId)} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#dc2626', color: '#fff', fontWeight: '700', cursor: 'pointer' }}>Delete</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Details Modal */}
                {selectedDetailProduct && (
                    <ProductDetailsModal product={selectedDetailProduct} lang={lang} onClose={() => setSelectedDetailProduct(null)} imgMeta={getProductImageMeta(selectedDetailProduct)} />
                )}
            </div>
        );
    }
    
    // 8. RENDER: FARMER DASHBOARD VIEW (100% Matching Uploaded Reference Design)
    // -------------------------------------------------------------------------
    return (
        <div className="farmer-products-root">
            {/* ================================================================= */}
            {/* A. TOP AGRICULTURAL BRANDING BANNER (100% Matching Reference)     */}
            {/* ================================================================= */}
            <div className="prod-top-hero-banner" style={{
                padding: 0,
                minHeight: 'auto',
                lineHeight: 0,
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1.5px solid #DCE7DD',
                boxShadow: '0 4px 20px rgba(18, 53, 42, 0.05)'
            }}>
                <img 
                    src="/products_hero_banner.png" 
                    alt="Agricultural Intelligence System - Smart Farming | Better Tomorrow" 
                    style={{
                        width: '100%',
                        height: 'auto',
                        display: 'block',
                        objectFit: 'cover'
                    }}
                    onError={(e) => {
                        // Fallback in case image is missing
                        e.currentTarget.parentElement.style.padding = '14px 28px';
                        e.currentTarget.parentElement.innerHTML = `
                            <div style="display:flex;align-items:center;gap:16px;">
                                <div style="width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#15803D,#0D5C2C);display:flex;align-items:center;justify-content:center;font-size:28px;">🍃</div>
                                <div>
                                    <h2 style="margin:0;font-size:22px;font-weight:900;color:#0F4C3A;">Agricultural Intelligence System</h2>
                                    <p style="margin:3px 0 0 0;font-size:13.5px;color:#52796F;font-weight:600;">Smart Farming | Better Tomorrow</p>
                                </div>
                            </div>
                        `;
                    }}
                />
            </div>

            {/* ================================================================= */}
            {/* B. SEARCH, CATEGORY NAVIGATION & ACTIVE CATEGORY BANNERS          */}
            {/* ================================================================= */}
            <div className="prod-main-section-card prod-main-section-compact">
                {/* Compact Filter & Sort Toolbar (No redundant heading or empty area) */}
                <div className="prod-compact-toolbar">
                    {/* Search Input */}
                    <div className="prod-search-box">
                        <span style={{
                            position: 'absolute',
                            left: '14px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: '#059669',
                            fontSize: '15px',
                            pointerEvents: 'none'
                        }}>
                            🔍
                        </span>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={lang === 'ta' ? 'பொருட்கள், சத்துக்கள் அல்லது பயிர்களைத் தேடுங்கள்...' : 'Search products, nutrients, or crops...'}
                            className="prod-search-input"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                style={{
                                    position: 'absolute',
                                    right: '10px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    color: '#94A3B8',
                                    cursor: 'pointer',
                                    fontSize: '13px'
                                }}
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div className="prod-compact-selects">
                        {/* All Categories Dropdown */}
                        <div className="prod-category-dropdown-wrapper">
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="prod-category-select"
                            >
                                <option value="all">{lang === 'ta' ? 'அனைத்து வகைகள்' : 'All Categories'}</option>
                                <option value="fertilizer">{lang === 'ta' ? 'உரங்கள்' : 'Fertilizers'}</option>
                                <option value="pesticide">{lang === 'ta' ? 'பூச்சிக்கொல்லிகள்' : 'Pesticides'}</option>
                                <option value="organic">{lang === 'ta' ? 'இயற்கை பொருட்கள்' : 'Organic Products'}</option>
                                <option value="soil">{lang === 'ta' ? 'மண் வளமூட்டிகள்' : 'Soil Enhancers'}</option>
                                <option value="growth">{lang === 'ta' ? 'வளர்ச்சி ஊக்குவிப்பிகள்' : 'Growth Promoters'}</option>
                            </select>
                            <span style={{
                                position: 'absolute',
                                left: '11px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                pointerEvents: 'none',
                                fontSize: '13px',
                                color: '#059669',
                                fontWeight: '900'
                            }}>
                                ⊞
                            </span>
                            <span style={{
                                position: 'absolute',
                                right: '11px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                pointerEvents: 'none',
                                fontSize: '10px',
                                color: '#64748B'
                            }}>
                                ▼
                            </span>
                        </div>

                        {/* Sort by Dropdown */}
                        <div className="prod-sort-inline">
                            <span className="prod-sort-label">{lang === 'ta' ? 'வரிசை:' : 'Sort by:'}</span>
                            <div style={{ position: 'relative' }}>
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="prod-sort-select"
                                >
                                    <option value="relevant">{lang === 'ta' ? 'மிகவும் பொருத்தமானவை' : 'Most Relevant'}</option>
                                    <option value="name_asc">{lang === 'ta' ? 'பெயர் (A - Z)' : 'Name (A - Z)'}</option>
                                    <option value="price_asc">{lang === 'ta' ? 'விலை (குறைவு → அதிகம்)' : 'Price (Low to High)'}</option>
                                    <option value="price_desc">{lang === 'ta' ? 'விலை (அதிகம் → குறைவு)' : 'Price (High to Low)'}</option>
                                    <option value="rating">{lang === 'ta' ? 'சிறந்த மதிப்பீடு' : 'Top Rated'}</option>
                                </select>
                                <span style={{
                                    position: 'absolute',
                                    right: '10px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    pointerEvents: 'none',
                                    fontSize: '9px',
                                    color: '#64748B'
                                }}>
                                    ▼
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Dedicated Selected Category Banner (Shown only when a specific category is selected in dropdown) */}
                {selectedCategory !== 'all' && CATEGORY_BANNERS[selectedCategory] && (() => {
                    const activeBanner = CATEGORY_BANNERS[selectedCategory];
                    return (
                        <div className="prod-active-cat-section">
                            <div
                                className="prod-active-cat-banner"
                                style={{
                                    backgroundImage: `linear-gradient(90deg, rgba(6, 46, 32, 0.92) 0%, rgba(6, 78, 50, 0.82) 55%, rgba(6, 46, 32, 0.58) 100%), url('${activeBanner.bgImage}')`,
                                    borderColor: activeBanner.accentColor
                                }}
                            >
                                <div className="prod-active-cat-left">
                                    <div className="prod-active-cat-icon-wrap">
                                        <img
                                            src={activeBanner.iconSrc}
                                            alt={lang === 'ta' ? activeBanner.titleTa : activeBanner.titleEn}
                                            className="prod-active-cat-icon"
                                        />
                                    </div>
                                    <div>
                                        <div className="prod-active-cat-kicker" style={{ color: activeBanner.accentColor }}>
                                            {lang === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட வகை' : 'SELECTED CATEGORY'}
                                        </div>
                                        <h2 className="prod-active-cat-title">
                                            {lang === 'ta' ? activeBanner.titleTa : activeBanner.titleEn}
                                        </h2>
                                        <p className="prod-active-cat-sub">
                                            {lang === 'ta' ? activeBanner.subtitleTa : activeBanner.subtitleEn}
                                        </p>
                                    </div>
                                </div>
                                <div className="prod-active-cat-right">
                                    <span className="prod-active-cat-count">
                                        {farmerFilteredProducts.length} {lang === 'ta' ? 'தயாரிப்புகள்' : 'Products'}
                                    </span>
                                    <button
                                        type="button"
                                        className="prod-active-cat-reset"
                                        onClick={() => setSelectedCategory('all')}
                                    >
                                        ← {lang === 'ta' ? 'அனைத்து வகைகள்' : 'All Categories'}
                                    </button>
                                </div>
                            </div>

                            {/* Quick Switcher across all 5 categories */}
                            <div className="prod-cat-quick-tabs" role="tablist" aria-label={lang === 'ta' ? 'வகை மாற்றி' : 'Category Switcher'}>
                                {FARMER_CATEGORY_CARDS.map((cat) => {
                                    const isActive = selectedCategory === cat.id;
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            role="tab"
                                            aria-selected={isActive}
                                            onClick={() => setSelectedCategory(cat.id)}
                                            className={`prod-cat-quick-tab${isActive ? ' is-active' : ''}`}
                                        >
                                            {lang === 'ta' ? cat.nameTa : cat.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })()}
            </div>

            {/* ================================================================= */}
            {/* C. AI RECOMMENDATION INSIGHTS (When Diagnosed, Crop or Soil Plan) */}
            {/* ================================================================= */}
            {(result || fertResult || cropResult) && (
                <div className="prod-ai-insight-box">
                    <div className="prod-ai-insight-icon">
                        ✨
                    </div>
                    <div className="prod-ai-insight-text">
                        <h3>
                            {result?.diseaseNameEn && result.diseaseNameEn.toLowerCase() !== 'healthy'
                                ? (lang === 'ta'
                                    ? `AI நோய் சிகிச்சை பொருத்தம்: ${result.cropNameTa || result.cropNameEn || 'பயிர்'} - ${result.diseaseNameTa || result.diseaseNameEn}`
                                    : `AI Diagnosis Treatment Match: ${result.diseaseNameEn} in ${result.cropNameEn || 'Crop'}`)
                                : fertResult?.recommendedFertilizer
                                ? (lang === 'ta'
                                    ? `AI மண் ஊட்டச்சத்து திட்டம்: ${fertResult.cropName || 'பயிர்'} - ${fertResult.recommendedFertilizer}`
                                    : `AI Soil Nutrient Plan: ${fertResult.recommendedFertilizer} for ${fertResult.cropName || 'Target Crop'}`)
                                : cropResult?.recommendedCrop
                                ? (lang === 'ta'
                                    ? `தேர்ந்தெடுக்கப்பட்ட பயிர் பொருத்தம்: ${cropResult.recommendedCropTa || cropResult.recommendedCrop}`
                                    : `Crop Recommendation Match: ${cropResult.recommendedCropEn || cropResult.recommendedCrop}`)
                                : (lang === 'ta' ? 'பயிர் சார்ந்த வேளாண் பரிந்துரைகள்' : 'Tailored Agronomic Recommendations')}
                        </h3>
                        <p>
                            {fertResult?.reasonForRecommendation ||
                             (result?.recommendations ? result.recommendations.slice(0, 200) + '...' :
                             (lang === 'ta'
                                ? 'உங்கள் பயிர் தேவைகள், மண் வள இலக்குகள் மற்றும் நோய் தடுப்பு வழிகாட்டுதல்களின் அடிப்படையில் இந்த தயாரிப்புகள் வரிசைப்படுத்தப்பட்டுள்ளன.'
                                : 'These products are ranked by agronomic compatibility with your selected crop requirements, soil health targets, and active disease prevention guidelines.'))}
                        </p>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* D. PRODUCT CARDS GRID (With Verified Genuine Photographs)         */}
            {/* ================================================================= */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#047857' }}>
                    <div style={{ fontSize: '32px', marginBottom: '12px' }}>🌾</div>
                    <strong style={{ fontSize: '16px' }}>
                        {lang === 'ta' ? 'சரிபார்க்கப்பட்ட வேளாண் பரிந்துரைகள் ஏற்றப்படுகின்றன...' : 'Loading verified agricultural recommendations...'}
                    </strong>
                </div>
            ) : error ? (
                <div style={{
                    textAlign: 'center',
                    padding: '40px 20px',
                    background: '#fef2f2',
                    borderRadius: '16px',
                    border: '1.5px solid #fecaca',
                    color: '#b91c1c'
                }}>
                    <strong style={{ fontSize: '15px' }}>Unable to load agricultural products.</strong>
                    <p style={{ margin: '6px 0 14px 0', fontSize: '13px' }}>Please verify the backend server connection and try again.</p>
                    <button
                        type="button"
                        onClick={fetchFarmerProducts}
                        style={{
                            background: '#b91c1c',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: '700',
                            cursor: 'pointer'
                        }}
                    >
                        Retry
                    </button>
                </div>
            ) : farmerFilteredProducts.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '60px 20px',
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1.5px solid #dcfce7',
                    boxShadow: 'var(--ag-shadow-sm)'
                }}>
                    <div style={{ fontSize: '40px', marginBottom: '10px' }}>📦</div>
                    <strong style={{ fontSize: '17px', color: '#064e3b' }}>
                        {lang === 'ta' ? 'பொருத்தமான வேளாண் பொருட்கள் எதுவும் இல்லை' : 'No matching agricultural products found'}
                    </strong>
                    <p style={{ margin: '6px auto 16px auto', fontSize: '13.5px', color: '#64748b', maxWidth: '440px' }}>
                        {lang === 'ta'
                            ? 'தற்போதைய தேடல் அல்லது வகை வடிப்பானுக்கு பொருந்தும் பொருட்கள் இல்லை. வடிப்பானை மீட்டமைக்கவும்.'
                            : 'No verified products match your current search or category filter. Try resetting your filter.'}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedCategory('all');
                            setSearchQuery('');
                        }}
                        style={{
                            background: '#047857',
                            color: '#ffffff',
                            border: 'none',
                            padding: '9px 18px',
                            borderRadius: '10px',
                            fontSize: '13px',
                            fontWeight: '700',
                            cursor: 'pointer'
                        }}
                    >
                        {lang === 'ta' ? 'வடிப்பான்களை அழி' : 'Clear Filters'}
                    </button>
                </div>
            ) : (
                <div id="prod-listings-grid" className="prod-cards-grid">
                    {farmerFilteredProducts.map((prod) => {
                        const imgMeta = getProductImageMeta(prod);
                        const isRecommended = (fertResult && (prod.productName || '').toLowerCase().includes((fertResult.recommendedFertilizer || '').toLowerCase())) ||
                                              (result && (prod.purpose || '').toLowerCase().includes((result.diseaseNameEn || '').toLowerCase())) ||
                                              (prod.rating >= 4.7);

                        return (
                            <div key={prod._id || prod.id} className="prod-card">
                                <div className="prod-card-img-wrapper">
                                    <img 
                                        src={imgMeta.src} 
                                        alt={imgMeta.alt} 
                                        className="prod-card-img"
                                        onError={(e) => { e.currentTarget.src = '/products/cat_fertilizers.png'; }}
                                    />
                                    {isRecommended && (
                                        <span className="prod-badge-ai">
                                            <span>✨</span>
                                            <span>{lang === 'ta' ? 'AI பரிந்துரை' : 'AI Recommended'}</span>
                                        </span>
                                    )}
                                    <span className="prod-badge-stock">
                                        ● {prod.stock || 'Availability not confirmed'}
                                    </span>
                                </div>

                                <div className="prod-card-body">
                                    <div className="prod-card-meta-row">
                                        <span className="prod-card-category-tag">
                                            {prod.category || 'Fertilizer'}
                                        </span>
                                        <span className="prod-card-rating">
                                            ⭐ {prod.rating || 4.8} ({prod.reviewsCount || '1.2k'})
                                        </span>
                                    </div>

                                    <div>
                                        <h3 className="prod-card-title">
                                            {lang === 'ta' && prod.productNameTa ? prod.productNameTa : prod.productName}
                                        </h3>
                                        <p className="prod-card-brand">
                                            by {prod.brand || 'Verified Manufacturer'}
                                        </p>
                                    </div>

                                    <p className="prod-card-desc">
                                        {lang === 'ta' && prod.purposeTa ? prod.purposeTa : (prod.purpose || prod.description || 'Optimal agronomic input formulation.')}
                                    </p>

                                    <div className="prod-card-footer">
                                        <div className="prod-card-price">
                                            {prod.price || 'Contact for price'}
                                        </div>

                                        <div className="prod-card-actions">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedDetailProduct(prod)}
                                                className="btn-prod-details"
                                            >
                                                {lang === 'ta' ? 'விவரங்கள்' : 'View Details'}
                                            </button>
                                            {prod.purchaseUrl ? (
                                                <a
                                                    href={prod.purchaseUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn-prod-buy"
                                                >
                                                    <span>🛒</span>
                                                    <span>{lang === 'ta' ? 'இப்போது வாங்கு' : 'Buy Now'}</span>
                                                </a>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedDetailProduct(prod)}
                                                    className="btn-prod-buy"
                                                    style={{ background: '#047857' }}
                                                >
                                                    <span>🛒</span>
                                                    <span>{lang === 'ta' ? 'கண்டறி' : 'Locate'}</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ================================================================= */}
            {/* E. 4-PILLAR TRUST & QUALITY ASSURANCE BAR                         */}
            {/* ================================================================= */}
            <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1.5px solid #dcfce7',
                padding: '20px 24px',
                boxShadow: 'var(--ag-shadow-sm)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '18px',
                alignItems: 'center'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#ecfdf5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                        🛡️
                    </div>
                    <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>Quality Assured</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Verified genuine brands</div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#ecfdf5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                        👥
                    </div>
                    <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>Farmer Friendly</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Simple dosage & safety guides</div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#ecfdf5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                        📈
                    </div>
                    <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>Optimal Yields</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Research-backed formulations</div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#ecfdf5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                        🌾
                    </div>
                    <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>TNAU Calibrated</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>State agronomic standards</div>
                    </div>
                </div>
            </div>

            {/* Product Details Modal */}
            {selectedDetailProduct && (
                <ProductDetailsModal
                    product={selectedDetailProduct}
                    lang={lang}
                    onClose={() => setSelectedDetailProduct(null)}
                    imgMeta={getProductImageMeta(selectedDetailProduct)}
                />
            )}
        </div>
    );
};

// -----------------------------------------------------------------------------
// REUSABLE PRODUCT DETAILS MODAL COMPONENT
// -----------------------------------------------------------------------------
const ProductDetailsModal = ({ product, lang, onClose, imgMeta }) => {
    return (
        <div className="prod-modal-overlay">
            <div className="prod-modal-card">
                <div className="prod-modal-header">
                    <div>
                        <span className="prod-card-category-tag">
                            {product.category || 'Agricultural Input'}
                        </span>
                        <h2 style={{ margin: '6px 0 0 0', fontSize: '20px', fontWeight: '800', color: '#064e3b' }}>
                            {lang === 'ta' && product.productNameTa ? product.productNameTa : product.productName}
                        </h2>
                        <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>
                            Brand: {product.brand || 'Verified Manufacturer'} • Price: <strong style={{ color: '#047857' }}>{product.price || 'Contact for price'}</strong> • Status: <strong style={{ color: '#0284c7' }}>{product.stock || 'Availability not confirmed'}</strong>
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: '#f1f5f9',
                            border: 'none',
                            borderRadius: '50%',
                            width: '34px',
                            height: '34px',
                            cursor: 'pointer',
                            fontSize: '18px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        ✕
                    </button>
                </div>

                <div className="prod-modal-body">
                    {/* Image with Verified License Badge */}
                    <div style={{
                        position: 'relative',
                        height: '210px',
                        background: '#f8fafc',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '1px solid #e2e8f0'
                    }}>
                        <img 
                            src={imgMeta.src} 
                            alt={imgMeta.alt} 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { e.currentTarget.src = '/products/cat_fertilizers.png'; }}
                        />
                        <div style={{
                            position: 'absolute',
                            bottom: '8px',
                            left: '8px',
                            background: 'rgba(15, 23, 42, 0.75)',
                            color: '#ffffff',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            backdropFilter: 'blur(4px)'
                        }}>
                            📷 Verified Photo: {imgMeta.source} ({imgMeta.license})
                        </div>
                    </div>

                    {/* Purpose / Target */}
                    <div style={{ background: '#f0fdf4', padding: '14px 16px', borderRadius: '12px', border: '1px solid #dcfce7' }}>
                        <strong style={{ color: '#15803d', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
                            🎯 Agronomic Purpose & Target:
                        </strong>
                        <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>
                            {lang === 'ta' && product.purposeTa ? product.purposeTa : (product.purpose || 'Optimal crop nourishment and health.')}
                        </p>
                    </div>

                    {/* Agricultural Benefits & Description */}
                    {product.description && (
                        <div style={{ background: '#f0fdf4', padding: '14px 16px', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
                            <strong style={{ color: '#166534', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
                                🌱 Agricultural Benefits:
                            </strong>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>
                                {lang === 'ta' && product.descriptionTa ? product.descriptionTa : product.description}
                            </p>
                        </div>
                    )}

                    {/* Suitable Crops */}
                    {product.crop && product.crop !== 'All Crops' && (
                        <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                            <strong style={{ color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
                                🌾 Verified Suitable Crops:
                            </strong>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>
                                {product.crop}
                            </p>
                        </div>
                    )}

                    {/* Specifications */}
                    {product.specifications && (
                        <div style={{ background: '#eff6ff', padding: '14px 16px', borderRadius: '12px', border: '1px solid #dbeafe' }}>
                            <strong style={{ color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
                                🧪 Chemical / Physical Specifications:
                            </strong>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>
                                {product.specifications}
                            </p>
                        </div>
                    )}

                    {/* Usage Instructions */}
                    <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <strong style={{ color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
                            ⚙️ Recommended Application & Dosage:
                        </strong>
                        <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>
                            {lang === 'ta' && product.usageInformationTa ? product.usageInformationTa : (product.usageInformation || 'Apply per local agronomic extension guidelines and soil test ratings.')}
                        </p>
                    </div>

                    {/* Precautions */}
                    {product.precautions && (
                        <div style={{ background: '#fffbeb', padding: '14px 16px', borderRadius: '12px', border: '1px solid #fef3c7' }}>
                            <strong style={{ color: '#b45309', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
                                ⚠️ Handling & Safety Precautions:
                            </strong>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>
                                {product.precautions}
                            </p>
                        </div>
                    )}

                    {/* Supplier / Distributor Info */}
                    {product.supplier && (
                        <div style={{ fontSize: '12.5px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>🏛️ Authorized Channel:</span>
                            <strong style={{ color: '#334155' }}>{product.supplier}</strong>
                        </div>
                    )}
                </div>

                <div className="prod-modal-footer">
                    {product.purchaseUrl && (
                        <a
                            href={product.purchaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-prod-buy"
                        >
                            <span>🛒</span>
                            <span>Visit Official Purchase Link</span>
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            padding: '9px 18px',
                            borderRadius: '10px',
                            border: '1px solid #cbd5e1',
                            background: '#f8fafc',
                            color: '#334155',
                            fontSize: '13px',
                            fontWeight: '700',
                            cursor: 'pointer'
                        }}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Products;
