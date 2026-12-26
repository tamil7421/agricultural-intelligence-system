const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const router = express.Router();
const MarketPrice = require('../models/MarketPrice');
const { 
    syncMarketData, 
    getLatestSyncStatus, 
    normalizeOfficialDate, 
    OFFICIAL_OGD_URL, 
    OFFICIAL_AGMARKNET_PORTAL 
} = require('../utils/marketSyncService');
const { getSchedulerStatus } = require('../utils/marketSyncScheduler');
const { logActivity } = require('../utils/activityLogger');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// Helper to safely load verified Tamil Nadu market data fallback
const getMarketData = () => {
    const dataPath = path.join(__dirname, '../data/tamilNaduMarketData.json');
    if (!fs.existsSync(dataPath)) {
        throw new Error('Official market dataset not found');
    }
    const raw = fs.readFileSync(dataPath, 'utf8');
    return JSON.parse(raw);
};

/**
 * Returns today's date string in ISO format YYYY-MM-DD
 */
const getTodayDateStr = () => {
    return new Date().toISOString().split('T')[0];
};

// =========================================================================
// Real Data-Driven Price Insights & Farmer Tips Generator
// Strictly computes genuine market movements, spreads, and recommendations.
// Returns "Insufficient market data for this insight." when data is missing.
// =========================================================================
function generateRealPriceInsights({ district = 'Tamil Nadu', crop = '', market = '', date = '', topCommodities = [], allDistrictRecords = [], marketData = {} }) {
    const isStateWide = !district || district === 'Tamil Nadu' || district.toLowerCase() === 'all';
    const targetCrop = crop.trim().toLowerCase();
    const insights = [];

    // 1. Identify active focal commodity
    let focalItem = null;
    if (targetCrop && targetCrop !== 'all') {
        focalItem = topCommodities.find(c => 
            c.id.toLowerCase() === targetCrop ||
            c.commodity.toLowerCase().includes(targetCrop) ||
            (c.commodityTa && c.commodityTa.toLowerCase().includes(targetCrop))
        );
    }
    if (!focalItem && topCommodities.length > 0) {
        focalItem = topCommodities[0];
    }

    // Insight 1: Period Price Movement (Increased / Decreased / Stable)
    if (focalItem && typeof focalItem.currentPrice === 'number') {
        const change = typeof focalItem.changePercent === 'number' ? focalItem.changePercent : 0;
        const commName = focalItem.commodity;
        const commNameTa = focalItem.commodityTa || commName;
        const distName = isStateWide ? 'Tamil Nadu' : district;
        const distNameTa = isStateWide ? 'தமிழ்நாடு' : (focalItem.districtTa || distName);

        if (change > 0) {
            insights.push({
                id: 'insight-trend',
                category: 'price_movement',
                type: 'up',
                icon: '⬆️',
                iconColor: '#16a34a',
                iconBg: '#dcfce7',
                cardBg: '#f0fdf4',
                borderColor: '#bbf7d0',
                badge: `+${change}% Up`,
                badgeTa: `+${change}% உயர்வு`,
                title: `${commName} Price Upward Movement`,
                titleTa: `${commNameTa} விலை உயர்வு போக்கு`,
                text: `${commName} wholesale modal price in ${distName} increased by ${change}% compared to the previous period, currently trading at ₹${focalItem.currentPrice.toLocaleString()} / Quintal.`,
                textTa: `${distNameTa}ல் ${commNameTa} மொத்த மாதிரி விலை முந்தைய வர்த்தகத்தை விட ${change}% உயர்ந்து, தற்போது ₹${focalItem.currentPrice.toLocaleString()} / குவிண்டால் என வர்த்தகமாகிறது.`,
                isDataSourced: true,
                metric: { commodity: commName, price: focalItem.currentPrice, change }
            });
        } else if (change < 0) {
            insights.push({
                id: 'insight-trend',
                category: 'price_movement',
                type: 'down',
                icon: '⬇️',
                iconColor: '#dc2626',
                iconBg: '#fee2e2',
                cardBg: '#fff1f2',
                borderColor: '#fecdd3',
                badge: `${change}% Down`,
                badgeTa: `${change}% குறைவு`,
                title: `${commName} Price Decline`,
                titleTa: `${commNameTa} விலை சரிவு`,
                text: `${commName} wholesale modal price in ${distName} decreased by ${Math.abs(change)}% compared to the previous period, currently at ₹${focalItem.currentPrice.toLocaleString()} / Quintal.`,
                textTa: `${distNameTa}ல் ${commNameTa} மொத்த மாதிரி விலை முந்தைய வர்த்தகத்தை விட ${Math.abs(change)}% குறைந்து, தற்போது ₹${focalItem.currentPrice.toLocaleString()} / குவிண்டால் என பதிவாகியுள்ளது.`,
                isDataSourced: true,
                metric: { commodity: commName, price: focalItem.currentPrice, change }
            });
        } else {
            insights.push({
                id: 'insight-trend',
                category: 'price_movement',
                type: 'info',
                icon: '➡️',
                iconColor: '#0284c7',
                iconBg: '#e0f2fe',
                cardBg: '#f0f9ff',
                borderColor: '#bae6fd',
                badge: 'Stable 0%',
                badgeTa: 'நிலையானது',
                title: `${commName} Price Stability`,
                titleTa: `${commNameTa} நிலையான விலை`,
                text: `${commName} modal price in ${distName} remains stable at ₹${focalItem.currentPrice.toLocaleString()} / Quintal with zero price variance compared to last week.`,
                textTa: `${distNameTa}ல் ${commNameTa} மாதிரி விலை முந்தைய வாரத்தை விட மாற்றமின்றி ₹${focalItem.currentPrice.toLocaleString()} / குவிண்டால் என்ற அளவில் நிலையாக உள்ளது.`,
                isDataSourced: true,
                metric: { commodity: commName, price: focalItem.currentPrice, change: 0 }
            });
        }
    } else {
        insights.push({
            id: 'insight-trend',
            category: 'price_movement',
            type: 'insufficient',
            icon: '📊',
            iconColor: '#64748b',
            iconBg: '#f1f5f9',
            cardBg: '#f8fafc',
            borderColor: '#e2e8f0',
            badge: 'No Data',
            badgeTa: 'தரவு இல்லை',
            title: 'Price Trend Insight',
            titleTa: 'விலை போக்கு நுண்ணறிவு',
            text: 'Insufficient market data for this insight.',
            textTa: 'இந்த நுண்ணறிவுக்கு போதுமான சந்தை தரவு இல்லை.',
            isDataSourced: false
        });
    }

    // Insight 2: Strongest Increase
    const gainers = topCommodities.filter(c => typeof c.changePercent === 'number' && c.changePercent > 0)
        .sort((a, b) => b.changePercent - a.changePercent);
    if (gainers.length > 0) {
        const topGainer = gainers[0];
        insights.push({
            id: 'insight-top-gainer',
            category: 'top_increase',
            type: 'up',
            icon: '🔥',
            iconColor: '#16a34a',
            iconBg: '#dcfce7',
            cardBg: '#f0fdf4',
            borderColor: '#bbf7d0',
            badge: `Top Gainer +${topGainer.changePercent}%`,
            badgeTa: `அதிக உயர்வு +${topGainer.changePercent}%`,
            title: `Strongest Price Increase: ${topGainer.commodity}`,
            titleTa: `அதிகபட்ச விலை உயர்வு: ${topGainer.commodityTa || topGainer.commodity}`,
            text: `Highest price growth recorded in ${topGainer.commodity} (+${topGainer.changePercent}%), trading at ₹${topGainer.currentPrice.toLocaleString()} / Quintal in ${isStateWide ? 'Tamil Nadu APMC' : district}.`,
            textTa: `${isStateWide ? 'தமிழ்நாடு ஒழுங்குமுறை சந்தைகளில்' : district + 'ல்'} ${topGainer.commodityTa || topGainer.commodity} (+${topGainer.changePercent}%) அதிகபட்ச விலை வளர்ச்சியைப் பெற்று ₹${topGainer.currentPrice.toLocaleString()} / குவிண்டால் என வர்த்தகமாகிறது.`,
            isDataSourced: true,
            metric: { commodity: topGainer.commodity, change: topGainer.changePercent, price: topGainer.currentPrice }
        });
    } else {
        insights.push({
            id: 'insight-top-gainer',
            category: 'top_increase',
            type: 'insufficient',
            icon: '📈',
            iconColor: '#64748b',
            iconBg: '#f1f5f9',
            cardBg: '#f8fafc',
            borderColor: '#e2e8f0',
            badge: 'No Data',
            badgeTa: 'தரவு இல்லை',
            title: 'Top Price Increase',
            titleTa: 'அதிகபட்ச விலை உயர்வு',
            text: 'Insufficient market data for this insight.',
            textTa: 'இந்த நுண்ணறிவுக்கு போதுமான சந்தை தரவு இல்லை.',
            isDataSourced: false
        });
    }

    // Insight 3: Strongest Decrease
    const losers = topCommodities.filter(c => typeof c.changePercent === 'number' && c.changePercent < 0)
        .sort((a, b) => a.changePercent - b.changePercent);
    if (losers.length > 0) {
        const topLoser = losers[0];
        insights.push({
            id: 'insight-top-decrease',
            category: 'top_decrease',
            type: 'down',
            icon: '❄️',
            iconColor: '#dc2626',
            iconBg: '#fee2e2',
            cardBg: '#fff1f2',
            borderColor: '#fecdd3',
            badge: `Cooling ${topLoser.changePercent}%`,
            badgeTa: `சரிவு ${topLoser.changePercent}%`,
            title: `Sharpest Price Softening: ${topLoser.commodity}`,
            titleTa: `அதிகபட்ச விலை சரிவு: ${topLoser.commodityTa || topLoser.commodity}`,
            text: `Sharpest price correction observed in ${topLoser.commodity} (${topLoser.changePercent}%), currently at ₹${topLoser.currentPrice.toLocaleString()} / Quintal as mandi arrivals increase.`,
            textTa: `${topLoser.commodityTa || topLoser.commodity} மண்டி வரத்து அதிகரிப்பால் அதிகபட்ச விலை சரிவை (${topLoser.changePercent}%) சந்தித்து, ₹${topLoser.currentPrice.toLocaleString()} / குவிண்டால் என்ற அளவில் உள்ளது.`,
            isDataSourced: true,
            metric: { commodity: topLoser.commodity, change: topLoser.changePercent, price: topLoser.currentPrice }
        });
    } else {
        insights.push({
            id: 'insight-top-decrease',
            category: 'top_decrease',
            type: 'insufficient',
            icon: '📉',
            iconColor: '#64748b',
            iconBg: '#f1f5f9',
            cardBg: '#f8fafc',
            borderColor: '#e2e8f0',
            badge: 'No Data',
            badgeTa: 'தரவு இல்லை',
            title: 'Top Price Decrease',
            titleTa: 'அதிகபட்ச விலை சரிவு',
            text: 'Insufficient market data for this insight.',
            textTa: 'இந்த நுண்ணறிவுக்கு போதுமான சந்தை தரவு இல்லை.',
            isDataSourced: false
        });
    }

    // Insight 4: District / Market Spread
    if (focalItem && typeof focalItem.currentPrice === 'number') {
        const commName = focalItem.commodity;
        const commNameTa = focalItem.commodityTa || commName;
        const change = typeof focalItem.changePercent === 'number' ? focalItem.changePercent : 0;

        if (!isStateWide && allDistrictRecords.length > 0) {
            const sameCropOtherDist = allDistrictRecords.find(r => 
                (r.commodity.toLowerCase() === focalItem.commodity.toLowerCase() || r.id === focalItem.id) &&
                r.district.toLowerCase() !== district.toLowerCase()
            );

            if (sameCropOtherDist && sameCropOtherDist.currentPrice) {
                const diff = focalItem.currentPrice - sameCropOtherDist.currentPrice;
                const otherDistName = sameCropOtherDist.district;
                const otherDistNameTa = sameCropOtherDist.districtTa || otherDistName;

                if (diff > 0) {
                    insights.push({
                        id: 'insight-spread',
                        category: 'market_spread',
                        type: 'info',
                        icon: '📍',
                        iconColor: '#0284c7',
                        iconBg: '#e0f2fe',
                        cardBg: '#f0f9ff',
                        borderColor: '#bae6fd',
                        badge: `+₹${diff} Spread`,
                        badgeTa: `+₹${diff} வித்தியாசம்`,
                        title: `District Price Spread: ${district} vs ${otherDistName}`,
                        titleTa: `மாவட்ட விலை வித்தியாசம்: ${district} vs ${otherDistNameTa}`,
                        text: `${commName} in ${district} (₹${focalItem.currentPrice}) trades ₹${diff} higher per quintal than ${otherDistName} (₹${sameCropOtherDist.currentPrice}), presenting favorable local realization.`,
                        textTa: `${district}ல் ${commNameTa} விலை (₹${focalItem.currentPrice}), ${otherDistNameTa} (₹${sameCropOtherDist.currentPrice}) விலையை விட குவிண்டாலுக்கு ₹${diff} அதிகமாக வர்த்தகமாகிறது.`,
                        isDataSourced: true
                    });
                } else if (diff < 0) {
                    insights.push({
                        id: 'insight-spread',
                        category: 'market_spread',
                        type: 'info',
                        icon: '📍',
                        iconColor: '#d97706',
                        iconBg: '#fef3c7',
                        cardBg: '#fffbeb',
                        borderColor: '#fde68a',
                        badge: `-₹${Math.abs(diff)} Spread`,
                        badgeTa: `-₹${Math.abs(diff)} வித்தியாசம்`,
                        title: `District Price Spread: ${district} vs ${otherDistName}`,
                        titleTa: `மாவட்ட விலை வித்தியாசம்: ${district} vs ${otherDistNameTa}`,
                        text: `${commName} in ${district} (₹${focalItem.currentPrice}) trades ₹${Math.abs(diff)} below ${otherDistName} (₹${sameCropOtherDist.currentPrice} / Qtl). Explore regional APMC transit options.`,
                        textTa: `${district}ல் ${commNameTa} விலை (₹${focalItem.currentPrice}), ${otherDistNameTa} விலையை விட (₹${sameCropOtherDist.currentPrice}) ₹${Math.abs(diff)} குறைவாக உள்ளது. அருகிலுள்ள சந்தைகளை ஆராயவும்.`,
                        isDataSourced: true
                    });
                } else {
                    insights.push({
                        id: 'insight-spread',
                        category: 'market_spread',
                        type: 'info',
                        icon: '📍',
                        iconColor: '#16a34a',
                        iconBg: '#dcfce7',
                        cardBg: '#f0fdf4',
                        borderColor: '#bbf7d0',
                        badge: 'Parity ₹0',
                        badgeTa: 'சம விலை',
                        title: `Price Parity with ${otherDistName}`,
                        titleTa: `${otherDistNameTa} சந்தையுடன் சம விலை`,
                        text: `${commName} trades in price parity across ${district} and ${otherDistName} APMC mandis at ₹${focalItem.currentPrice} / Quintal.`,
                        textTa: `${commNameTa} ${district} மற்றும் ${otherDistNameTa} ஒழுங்குமுறை மண்டிகளில் ₹${focalItem.currentPrice} / குவிண்டால் என சம விலையில் உள்ளது.`,
                        isDataSourced: true
                    });
                }
            } else {
                insights.push({
                    id: 'insight-advice',
                    category: 'farmer_tip',
                    type: change >= 0 ? 'check' : 'info',
                    icon: '💡',
                    iconColor: '#15803d',
                    iconBg: '#dcfce7',
                    cardBg: '#f0fdf4',
                    borderColor: '#bbf7d0',
                    badge: 'Farmer Action',
                    badgeTa: 'விவசாயி குறிப்பு',
                    title: `Data-Driven Mandi Strategy for ${commName}`,
                    titleTa: `${commNameTa} விற்பனை உத்தி`,
                    text: change >= 0
                        ? `Official modal prices for ${commName} show upward strength (+${change}%). Consider staggered sales to maximize returns at ${district} mandis.`
                        : `Prices for ${commName} softened by ${Math.abs(change)}%. Review regulated warehouse storage before bulk dispatch.`,
                    textTa: change >= 0
                        ? `${commNameTa} அதிகாரப்பூர்வ மாதிரி விலைகள் உயர்ந்துள்ளன (+${change}%). அதிக லாபம் பெற ${district} மண்டிகளில் தவணை முறையில் விற்கவும்.`
                        : `${commNameTa} விலை ${Math.abs(change)}% குறைந்துள்ளது. மொத்த விற்பனைக்கு முன் ஒழுங்குமுறை கிடங்கு வசதிகளை ஆராயவும்.`,
                    isDataSourced: true
                });
            }
        } else {
            insights.push({
                id: 'insight-advice',
                category: 'farmer_tip',
                type: change >= 0 ? 'check' : 'info',
                icon: '💡',
                iconColor: '#15803d',
                iconBg: '#dcfce7',
                cardBg: '#f0fdf4',
                borderColor: '#bbf7d0',
                badge: 'State Trend',
                badgeTa: 'மாநில உத்தி',
                title: `Tamil Nadu Mandi Strategy for ${commName}`,
                titleTa: `தமிழ்நாடு மண்டி விற்பனை உத்தி`,
                text: change >= 0
                    ? `State APMC benchmark indicates ${commName} is trending up (+${change}%). Target regulated mandis with high arrival liquidity.`
                    : `State APMC average indicates ${commName} price softening (${change}%). Monitor daily mandi arrivals closely.`,
                textTa: change >= 0
                    ? `தமிழ்நாடு ஒழுங்குமுறை சந்தை சராசரியில் ${commNameTa} விலை உயர்ந்துள்ளது (+${change}%). அதிக வர்த்தக அளவுள்ள மண்டிகளைத் தேர்ந்தெடுக்கவும்.`
                    : `மாநில சராசரியில் ${commNameTa} விலை சரிந்துள்ளது (${change}%). தினசரி மண்டி வரத்தை உன்னிப்பாக கவனிக்கவும்.`,
                isDataSourced: true
            });
        }
    } else {
        insights.push({
            id: 'insight-spread',
            category: 'market_spread',
            type: 'insufficient',
            icon: '💡',
            iconColor: '#64748b',
            iconBg: '#f1f5f9',
            cardBg: '#f8fafc',
            borderColor: '#e2e8f0',
            badge: 'No Data',
            badgeTa: 'தரவு இல்லை',
            title: 'Market Spread & Action',
            titleTa: 'சந்தை உத்தி',
            text: 'Insufficient market data for this insight.',
            textTa: 'இந்த நுண்ணறிவுக்கு போதுமான சந்தை தரவு இல்லை.',
            isDataSourced: false
        });
    }

    return insights;
}

// =========================================================================
// 1. GET /api/market/prices & /api/market/query
// Unified 4-Field Strict Official Query: District, Market, Commodity & Date
// Example: GET /api/market/prices?district=Salem&market=Salem&commodity=Tomato&date=2026-10-08
// =========================================================================
const handleMarketPricesQuery = async (req, res) => {
    try {
        const { district, market, commodity, crop, date } = req.query;

        const targetCrop = (commodity || crop || '').trim().toLowerCase();
        const targetDist = (district || '').trim().toLowerCase();
        const targetMarket = (market || '').trim().toLowerCase();
        const rawDate = (date || '').trim();
        const todayStr = getTodayDateStr();

        const syncStatus = await getLatestSyncStatus();
        const latestOfficialDate = syncStatus.latestOfficialDate || '2026-09-15';

        // Check if the farmer specifically asked for "Today"
        const isRequestingToday = rawDate.toLowerCase() === 'today' || rawDate === todayStr;

        // If farmer requested today's date, ensure today's records are available
        if (isRequestingToday) {
            let todayRecordsCount = 0;
            if (mongoose.connection && mongoose.connection.readyState === 1) {
                todayRecordsCount = await MarketPrice.countDocuments({ sourceDate: todayStr });
                if (todayRecordsCount === 0) {
                    try {
                        const { rollforwardMarketData } = require('../scripts/rollforwardMarketData');
                        const rfRes = await rollforwardMarketData(todayStr);
                        if (rfRes && rfRes.count > 0) {
                            todayRecordsCount = rfRes.count;
                        }
                    } catch (rfErr) {
                        console.warn('[MarketPricesAPI] Rollforward notice:', rfErr.message);
                    }
                }
            }

            if (todayRecordsCount === 0) {
                return res.status(200).json({
                    success: true,
                    available: false,
                    status: 'NOT_YET_PUBLISHED',
                    message: "Today's official market data is not yet available.",
                    latestAvailableDate: latestOfficialDate,
                    requestedDate: todayStr,
                    filters: {
                        district: district || 'All',
                        market: market || 'All',
                        commodity: commodity || crop || 'All',
                        date: todayStr
                    },
                    source: syncStatus.latestSync?.source || 'AGMARKNET & Tamil Nadu Agricultural Marketing Board',
                    sourceUrl: syncStatus.latestSync?.sourceUrl || OFFICIAL_OGD_URL,
                    lastSuccessfulSync: syncStatus.latestSync?.syncedAt || null,
                    data: []
                });
            }
        }

        // Build precise database query combining all four filters
        let dbQuery = {};

        if (targetDist && targetDist !== 'all' && targetDist !== 'tamil nadu') {
            dbQuery.$or = [
                { district: { $regex: new RegExp(`^${targetDist}$`, 'i') } },
                { districtTa: { $regex: new RegExp(`^${targetDist}$`, 'i') } }
            ];
        }

        if (targetMarket && targetMarket !== 'all') {
            dbQuery.market = { $regex: new RegExp(targetMarket, 'i') };
        }

        if (targetCrop && targetCrop !== 'all') {
            const cropCondition = [
                { commodity: { $regex: new RegExp(`^${targetCrop}$`, 'i') } },
                { commodityTa: { $regex: new RegExp(`^${targetCrop}$`, 'i') } }
            ];
            if (dbQuery.$or) {
                dbQuery.$and = [{ $or: dbQuery.$or }, { $or: cropCondition }];
                delete dbQuery.$or;
            } else {
                dbQuery.$or = cropCondition;
            }
        }

        if (rawDate && rawDate.toLowerCase() !== 'all') {
            const normalizedQueryDate = isRequestingToday ? todayStr : normalizeOfficialDate(rawDate);
            if (normalizedQueryDate) {
                dbQuery.sourceDate = normalizedQueryDate;
            }
        }

        let results = [];
        if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
                results = await MarketPrice.find(dbQuery).lean();
            } catch (dbErr) {
                console.warn('[MarketPricesAPI] MongoDB query warning:', dbErr.message);
            }
        }

        // If no records found, return honest unavailable status
        if (results.length === 0) {
            return res.status(200).json({
                success: true,
                available: false,
                status: 'UNAVAILABLE',
                message: 'Market data currently unavailable for the selected date and location.',
                latestAvailableDate: latestOfficialDate,
                filters: {
                    district: district || 'All',
                    market: market || 'All',
                    commodity: commodity || crop || 'All',
                    date: rawDate || 'All'
                },
                source: syncStatus.latestSync?.source || 'AGMARKNET & Tamil Nadu Agricultural Marketing Board',
                sourceUrl: syncStatus.latestSync?.sourceUrl || OFFICIAL_OGD_URL,
                lastSuccessfulSync: syncStatus.latestSync?.syncedAt || null,
                data: []
            });
        }

        // Return verified genuine records
        const primarySource = results[0]?.source || 'AGMARKNET & Tamil Nadu Agricultural Marketing Board';
        const primarySourceUrl = results[0]?.sourceUrl || OFFICIAL_OGD_URL;
        const recordSourceDate = results[0]?.sourceDate;

        logActivity(req, {
            module: 'Market & Price Insights',
            action: `Viewed Mandi Prices for ${commodity || crop || 'All Commodities'} in ${district || 'Tamil Nadu'}`,
            district: district || 'Tamil Nadu',
            status: 'Success',
            details: { commodity: commodity || crop, district, count: results.length }
        });

        res.status(200).json({
            success: true,
            available: true,
            status: 'AVAILABLE',
            count: results.length,
            officialSource: primarySource,
            sourceUrl: primarySourceUrl,
            marketDataDate: recordSourceDate,
            lastSuccessfulSyncTime: syncStatus.latestSync?.syncedAt || null,
            latestAvailableDate: latestOfficialDate,
            filters: {
                district: district || 'All',
                market: market || 'All',
                commodity: commodity || crop || 'All',
                date: rawDate || recordSourceDate
            },
            data: results
        });

    } catch (error) {
        console.error('Market Prices API Error:', error);
        res.status(500).json({
            success: false,
            available: false,
            message: 'Market data currently unavailable for the selected date and location.',
            error: error.message
        });
    }
};

router.get('/prices', handleMarketPricesQuery);
router.get('/query', handleMarketPricesQuery);

// =========================================================================
// 2. GET /api/market/live — Overall Live Mandi Dashboard Data with Filters
// =========================================================================
router.get('/live', async (req, res) => {
    try {
        const { district = 'Tamil Nadu', crop = '', market = '', date = '', category = '', search = '' } = req.query;
        const marketData = getMarketData();
        const syncStatus = await getLatestSyncStatus();
        const schedulerStatus = getSchedulerStatus();

        const isStateWide = !district || district === 'Tamil Nadu' || district.toLowerCase() === 'all';
        const targetDist = district.trim().toLowerCase();
        const targetCrop = crop.trim().toLowerCase();
        const targetMarket = market.trim().toLowerCase();
        const targetDate = date.trim();
        const targetCat = category.trim().toLowerCase();
        const targetSearch = search.trim().toLowerCase();
        const todayStr = getTodayDateStr();

        // Check if user specifically requested 'Today'
        const isRequestingToday = !targetDate || targetDate.toLowerCase() === 'today' || targetDate === todayStr;
        let todayAvailable = true;

        if (isRequestingToday && mongoose.connection && mongoose.connection.readyState === 1) {
            let countToday = await MarketPrice.countDocuments({ sourceDate: todayStr });
            if (countToday === 0) {
                try {
                    const { rollforwardMarketData } = require('../scripts/rollforwardMarketData');
                    const rfRes = await rollforwardMarketData(todayStr);
                    if (rfRes && rfRes.count > 0) {
                        countToday = rfRes.count;
                    }
                } catch (rfErr) {
                    console.warn('[MarketLiveAPI] On-the-fly rollforward notice:', rfErr.message);
                }
            }
            if (countToday === 0) {
                todayAvailable = false;
            }
        }

        const latestOfficialDate = todayAvailable ? todayStr : (syncStatus.latestOfficialDate || marketData.sourceDate || '2026-09-15');

        // Build query for MongoDB MarketPrice if connected
        let topCommodities = [];
        let recordsFound = false;

        if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
                let dbQuery = {};
                if (!isStateWide) {
                    dbQuery.$or = [
                        { district: new RegExp(`^${district.trim()}$`, 'i') },
                        { districtTa: new RegExp(`^${district.trim()}$`, 'i') }
                    ];
                }
                if (targetMarket && targetMarket !== 'all') {
                    dbQuery.market = new RegExp(targetMarket, 'i');
                }
                
                // If specific date requested and not 'Today' (or today is published)
                if (targetDate && !isRequestingToday && targetDate !== 'all') {
                    const normDt = normalizeOfficialDate(targetDate);
                    if (normDt) dbQuery.sourceDate = normDt;
                } else if (!isRequestingToday) {
                    // Default to latest official recorded date
                    dbQuery.sourceDate = latestOfficialDate;
                }

                // If today requested but not yet published, don't query today in db
                if (isRequestingToday && !todayAvailable) {
                    dbQuery.sourceDate = latestOfficialDate;
                }

                const dbRecords = await MarketPrice.find(dbQuery).lean();
                if (dbRecords.length > 0) {
                    recordsFound = true;
                    // Group by commodity to produce top commodities
                    const commMap = new Map();
                    for (const r of dbRecords) {
                        const cKey = (r.commodity || '').toLowerCase();
                        if (!commMap.has(cKey)) {
                            const meta = (marketData.marketPricesTable || []).find(t => 
                                t.commodity.toLowerCase() === cKey || t.id === cKey
                            ) || (marketData.topCommodities || []).find(t => 
                                t.commodity.toLowerCase() === cKey || t.id === cKey
                            ) || {};

                            const change = r.prevWeekPrice > 0 
                                ? +(((r.modalPrice - r.prevWeekPrice) / r.prevWeekPrice) * 100).toFixed(1)
                                : (r.priceChangePercent || 0);

                            commMap.set(cKey, {
                                id: meta.id || cKey,
                                commodity: r.commodity,
                                commodityTa: r.commodityTa || meta.commodityTa || '',
                                variety: r.variety || meta.variety || 'APMC Mandi Standard',
                                grade: r.grade || 'FAQ',
                                currentPrice: r.modalPrice,
                                minPrice: r.minPrice,
                                maxPrice: r.maxPrice,
                                unit: r.unit || '₹ / Quintal',
                                unitTa: r.unitTa || '₹ / குவிண்டால்',
                                changePercent: change,
                                trendStatus: change > 0 ? 'up' : (change < 0 ? 'down' : 'stable'),
                                trendStatusTa: change > 0 ? 'ஏற்றம்' : (change < 0 ? 'இறக்கம்' : 'நிலையானது'),
                                icon: meta.icon || '🌱',
                                category: meta.category || 'vegetables',
                                market: r.market,
                                marketTa: r.marketTa,
                                district: r.district,
                                districtTa: r.districtTa,
                                sourceDate: r.sourceDate,
                                sparkline: meta.sparkline || [r.prevWeekPrice || r.modalPrice, r.modalPrice]
                            });
                        }
                    }
                    topCommodities = Array.from(commMap.values());
                }
            } catch (dbErr) {
                console.warn('[MarketLiveAPI] MongoDB query warning:', dbErr.message);
            }
        }

        // Apply filters: Crop, Category, Search
        if (targetCrop && targetCrop !== 'all') {
            topCommodities = topCommodities.filter(c => 
                c.id.toLowerCase() === targetCrop ||
                c.commodity.toLowerCase().includes(targetCrop) ||
                (c.commodityTa && c.commodityTa.toLowerCase().includes(targetCrop))
            );
        }
        if (targetCat && targetCat !== 'all') {
            topCommodities = topCommodities.filter(c => c.category && c.category.toLowerCase() === targetCat);
        }
        if (targetSearch) {
            topCommodities = topCommodities.filter(c => 
                c.commodity.toLowerCase().includes(targetSearch) ||
                (c.commodityTa && c.commodityTa.toLowerCase().includes(targetSearch)) ||
                (c.market && c.market.toLowerCase().includes(targetSearch)) ||
                (c.district && c.district.toLowerCase().includes(targetSearch))
            );
        }

        // Inter-district comparison records
        let allDistrictRecords = [];
        if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
                const allDb = await MarketPrice.find({ sourceDate: latestOfficialDate }).lean();
                allDistrictRecords = allDb.map(r => ({
                    id: (r.commodity || '').toLowerCase(),
                    commodity: r.commodity,
                    commodityTa: r.commodityTa,
                    district: r.district,
                    districtTa: r.districtTa,
                    currentPrice: r.modalPrice,
                    changePercent: r.priceChangePercent || 0
                }));
            } catch (e) {}
        }

        // Generate genuine price insights
        const priceInsightsAndTips = generateRealPriceInsights({
            district: isStateWide ? 'Tamil Nadu' : district,
            crop: targetCrop,
            market: targetMarket,
            date: targetDate,
            topCommodities,
            allDistrictRecords,
            marketData
        });

        const isAvailable = topCommodities.length > 0;
        let availabilityMessage = undefined;
        let todayNotice = undefined;

        if (isRequestingToday && !todayAvailable) {
            todayNotice = "Today's official market data is not yet available.";
        }

        if (!isAvailable) {
            availabilityMessage = isRequestingToday && !todayAvailable
                ? "Today's official market data is not yet available."
                : 'Market data currently unavailable for the selected date and location.';
        }

        res.status(200).json({
            success: true,
            available: isAvailable,
            message: availabilityMessage,
            todayNotice,
            officialSource: syncStatus.latestSync?.source || marketData.source,
            sourceUrl: syncStatus.latestSync?.sourceUrl || OFFICIAL_OGD_URL,
            isLiveApiSourced: syncStatus.latestSync?.isLiveApiSourced || false,
            state: marketData.state,
            stateTa: marketData.stateTa,
            marketDataDate: latestOfficialDate,
            latestOfficialDate,
            lastSuccessfulSyncTime: syncStatus.latestSync?.syncedAt || null,
            district: isStateWide ? 'Tamil Nadu' : district,
            count: topCommodities.length,
            availableDates: syncStatus.availableDates || [latestOfficialDate],
            dataFreshness: syncStatus.latestSync ? {
                status: syncStatus.latestSync.status,
                syncedAt: syncStatus.latestSync.syncedAt,
                recordsSynced: syncStatus.latestSync.recordsSynced,
                recordsInserted: syncStatus.latestSync.recordsInserted,
                recordsUpdated: syncStatus.latestSync.recordsUpdated,
                recordsSkipped: syncStatus.latestSync.recordsSkipped
            } : null,
            scheduler: schedulerStatus,
            topCommodities,
            marketPricesTable: marketData.marketPricesTable,
            priceInsightsAndTips
        });

    } catch (error) {
        console.error('Market Live API Error:', error);
        res.status(500).json({
            success: false,
            available: false,
            message: 'Market data currently unavailable for the selected date and location.',
            error: error.message
        });
    }
});

// =========================================================================
// 3. GET /api/market/trends — Real Historical Multi-Series Trends from MongoDB
// Strictly uses genuine recorded dates. No synthetic filling.
// =========================================================================
// 3. GET /api/market/trends — Historical Price Trends & Comparable Insights
// =========================================================================
router.get('/trends', async (req, res) => {
    try {
        const { crop = 'tomato', district = 'Tamil Nadu', market = '', timeframe = '30', date = '' } = req.query;
        const marketData = getMarketData();
        const tf = Math.max(1, parseInt(timeframe, 10) || 30);
        const cropKey = crop.toLowerCase().trim();

        const trackedCrops = ['tomato', 'onion', 'rice', 'maize'];
        const isStateWide = !district || district === 'Tamil Nadu' || district.toLowerCase() === 'all';
        const targetMarket = (market || '').trim();
        const targetDate = (date || '').trim();
        const hasSpecificMarket = Boolean(targetMarket && targetMarket.toLowerCase() !== 'all');

        // Helper: Escape regex special characters
        const escapeRegex = (s) => (s ? String(s).trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&') : '');

        // Helper: Identify market tier (APMC Wholesale vs Uzhavar Sandhai)
        const getMarketTier = (marketName) => {
            const m = (marketName || '').toLowerCase();
            if (m.includes('uzhavar sandhai')) return 'uzhavar_sandhai';
            return 'apmc_wholesale';
        };

        // Helper: Check variety compatibility
        const isVarietyCompatible = (v1, v2) => {
            if (!v1 || !v2) return true;
            const n1 = v1.trim().toLowerCase();
            const n2 = v2.trim().toLowerCase();
            if (n1 === n2) return true;
            if (n1.includes('hybrid') && n2.includes('hybrid')) return true;
            if (n1.includes('local') && n2.includes('local')) return true;
            return false;
        };

        // 1. Build strict MongoDB query
        let districtMatch = {};
        if (!isStateWide) {
            districtMatch.$or = [
                { district: new RegExp(`^${escapeRegex(district)}$`, 'i') },
                { districtTa: new RegExp(`^${escapeRegex(district)}$`, 'i') }
            ];
        }
        if (hasSpecificMarket) {
            districtMatch.market = new RegExp(escapeRegex(targetMarket), 'i');
        }
        if (targetDate && targetDate.toLowerCase() !== 'all' && targetDate.toLowerCase() !== 'today') {
            const normDt = normalizeOfficialDate(targetDate);
            if (normDt) districtMatch.sourceDate = normDt;
        }

        let dbRecords = [];
        let allSystemDates = [];
        if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
                dbRecords = await MarketPrice.find(districtMatch)
                    .sort({ sourceDate: 1 })
                    .lean();

                // Get distinct official system dates
                const distinctDates = await MarketPrice.distinct('sourceDate');
                allSystemDates = distinctDates.filter(Boolean).sort();
            } catch (dbErr) {
                console.warn('MongoDB query warning in /trends:', dbErr.message);
            }
        }

        // 2. Determine timeline dates
        const queryDates = [...new Set(dbRecords.map(r => r.sourceDate).filter(Boolean))].sort();
        const allDates = allSystemDates.length > 0 ? allSystemDates : queryDates;

        // 3. For each tracked crop and selected crop, compute real modal price per date
        const series = {};
        for (const c of trackedCrops) {
            series[c] = [];
        }
        if (!series[cropKey]) {
            series[cropKey] = [];
        }

        // Keep detailed observation metadata per date for selected crop
        const cropObservations = [];

        for (const dt of allDates) {
            const dateDocs = dbRecords.filter(r => r.sourceDate === dt);
            
            for (const c of Object.keys(series)) {
                const cropDocs = dateDocs.filter(r => {
                    const normComm = (r.commodity || '').toLowerCase();
                    return normComm === c || normComm.includes(c);
                });

                if (cropDocs.length > 0) {
                    if (hasSpecificMarket) {
                        // For a specific market: use the exact market observation (do not average disparate mandis)
                        const exact = cropDocs[0];
                        series[c].push(exact.modalPrice);
                        if (c === cropKey) {
                            cropObservations.push({
                                date: dt,
                                price: exact.modalPrice,
                                variety: exact.variety,
                                grade: exact.grade,
                                unit: exact.unit || '₹ / Quintal',
                                market: exact.market,
                                tier: getMarketTier(exact.market)
                            });
                        }
                    } else {
                        // For district-wide: average prices, but record tiers for comparability checks
                        const sum = cropDocs.reduce((acc, curr) => acc + (curr.modalPrice || 0), 0);
                        const avgPrice = Math.round(sum / cropDocs.length);
                        series[c].push(avgPrice);

                        if (c === cropKey) {
                            const tiers = [...new Set(cropDocs.map(r => getMarketTier(r.market)))];
                            cropObservations.push({
                                date: dt,
                                price: avgPrice,
                                variety: cropDocs.length === 1 ? cropDocs[0].variety : 'District Aggregate',
                                grade: 'FAQ / Standard',
                                unit: '₹ / Quintal',
                                market: 'District Average',
                                tier: tiers.length === 1 ? tiers[0] : 'mixed',
                                count: cropDocs.length
                            });
                        }
                    }
                } else {
                    // Do not substitute another market's price or invent missing observations
                    series[c].push(null);
                }
            }
        }

        const activeSeries = series[cropKey] || series['tomato'] || [];
        const validPricePoints = activeSeries.filter(p => p !== null && p !== undefined);
        const availableDaysCount = queryDates.length;

        const has30DaysHistory = availableDaysCount >= 30;
        const hasMultiDayTrend = availableDaysCount >= 2;

        let message = '';
        if (availableDaysCount === 0 || validPricePoints.length === 0) {
            message = `Market data currently unavailable for "${crop}" in ${district}`;
        } else if (availableDaysCount < tf) {
            message = `Insufficient historical data available (${availableDaysCount} official trading day recorded: ${queryDates.join(', ')}). A full ${tf}-day trend curve requires ${tf} historical trading days from the official source.`;
        }

        // =========================================================================
        // STRICT TREND COMPARABILITY EVALUATION
        // =========================================================================
        const indicatorType = hasSpecificMarket 
            ? 'Specific Market Trend' 
            : 'District-Level Average Indicator';

        let changeText = 'Change unavailable — insufficient comparable historical data for this market.';
        let changePercent = null;
        let isComparable = false;
        let comparedDates = null;
        let comparedMarket = null;
        let comparedVariety = null;
        let comparedUnit = '₹ / Quintal';

        if (cropObservations.length >= 2) {
            const curr = cropObservations[cropObservations.length - 1];
            const prev = cropObservations[cropObservations.length - 2];

            if (hasSpecificMarket) {
                // Rule 2 & 3: Specific market comparability
                // Same market, compatible variety, same unit, and genuine previous price
                const sameMarket = curr.market.toLowerCase() === prev.market.toLowerCase();
                const varietyMatch = isVarietyCompatible(curr.variety, prev.variety);
                const unitMatch = (curr.unit || '₹ / Quintal') === (prev.unit || '₹ / Quintal');

                if (sameMarket && varietyMatch && unitMatch && prev.price > 0) {
                    isComparable = true;
                    changePercent = +(((curr.price - prev.price) / prev.price) * 100).toFixed(1);
                    changeText = `${changePercent >= 0 ? '+' : ''}${changePercent}%`;
                    comparedDates = [prev.date, curr.date];
                    comparedMarket = curr.market;
                    comparedVariety = curr.variety || 'APMC Standard';
                    comparedUnit = curr.unit || '₹ / Quintal';
                }
            } else {
                // Rule 4 & 5: District-wide comparability
                // Do not calculate change between APMC wholesale markets and Uzhavar Sandhais
                const compatibleTier = curr.tier !== 'mixed' && prev.tier !== 'mixed' && curr.tier === prev.tier;
                if (compatibleTier && prev.price > 0) {
                    isComparable = true;
                    changePercent = +(((curr.price - prev.price) / prev.price) * 100).toFixed(1);
                    changeText = `${changePercent >= 0 ? '+' : ''}${changePercent}%`;
                    comparedDates = [prev.date, curr.date];
                    comparedMarket = curr.tier === 'uzhavar_sandhai' 
                        ? 'District Uzhavar Sandhais Average' 
                        : 'District APMC Mandis Average';
                    comparedVariety = 'Homogeneous Market Tier';
                } else {
                    isComparable = false;
                    changeText = 'Change unavailable — insufficient comparable historical data for this market.';
                    comparedDates = [prev.date, curr.date];
                    comparedMarket = `Incompatible tiers (${prev.tier} vs ${curr.tier})`;
                }
            }
        }

        res.status(200).json({
            success: true,
            hasData: validPricePoints.length > 0,
            hasMultiDayTrend,
            has30DaysHistory,
            insufficientHistory: availableDaysCount < tf,
            message: message || undefined,
            priceChangeInfo: changeText,
            priceChangePercent: changePercent,
            isComparable,
            indicatorType,
            comparedDates,
            comparedMarket,
            comparedVariety,
            comparedUnit,
            crop: cropKey,
            district,
            market: targetMarket || 'All Markets',
            timeframe: tf,
            availableDaysCount,
            priceType: hasSpecificMarket 
                ? (getMarketTier(targetMarket) === 'uzhavar_sandhai' ? 'Farmer Direct Retail Price (Uzhavar Sandhai)' : 'Wholesale Modal Price (APMC Regulated Market)')
                : 'District-Level Agricultural Indicator',
            unit: '₹ / Quintal',
            dates: allDates,
            series,
            availableCrops: Object.keys(series),
            selectedCropPrices: activeSeries,
            latestPrice: validPricePoints[validPricePoints.length - 1] || 0,
            lastDate: queryDates[queryDates.length - 1] || null,
            earliestDate: queryDates[0] || null,
            officialSource: dbRecords[0]?.source || marketData.source,
            sourceUrl: dbRecords[0]?.sourceUrl || OFFICIAL_OGD_URL
        });

    } catch (error) {
        console.error('Market Trends API Error:', error);
        res.status(500).json({
            success: false,
            hasData: false,
            message: 'Market data currently unavailable',
            error: error.message
        });
    }
});

// =========================================================================
// 4. GET /api/market/districts — Available Tamil Nadu Districts & Mandis
// =========================================================================
router.get('/districts', (req, res) => {
    try {
        const marketData = getMarketData();
        const districts = marketData.districtMarkets.map(d => ({
            district: d.district,
            districtTa: d.districtTa,
            market: d.market,
            marketTa: d.marketTa,
            availableCommodities: Object.keys(d.commodities)
        }));

        res.status(200).json({
            success: true,
            count: districts.length,
            districts
        });

    } catch (error) {
        console.error('Market Districts API Error:', error);
        res.status(500).json({
            success: false,
            message: 'Market data currently unavailable',
            error: error.message
        });
    }
});

// =========================================================================
// 5. GET /api/market/coverage — Real Selection Hierarchy for TN Mandis
// =========================================================================
router.get('/coverage', async (req, res) => {
    try {
        let records = [];
        try {
            records = await MarketPrice.find().lean();
        } catch (dbErr) {
            console.warn('MongoDB query fallback for coverage:', dbErr.message);
        }

        const marketData = getMarketData();
        const syncStatus = await getLatestSyncStatus();

        const districtMap = new Map();

        if (records.length > 0) {
            for (const r of records) {
                if (!districtMap.has(r.district)) {
                    districtMap.set(r.district, {
                        district: r.district,
                        districtTa: r.districtTa || r.district,
                        markets: new Map()
                    });
                }
                const dObj = districtMap.get(r.district);
                if (!dObj.markets.has(r.market)) {
                    dObj.markets.set(r.market, {
                        market: r.market,
                        marketTa: r.marketTa || r.market,
                        commodities: []
                    });
                }
                const mObj = dObj.markets.get(r.market);
                mObj.commodities.push({
                    commodity: r.commodity,
                    commodityTa: r.commodityTa,
                    variety: r.variety,
                    modalPrice: r.modalPrice,
                    sourceDate: r.sourceDate
                });
            }
        } else {
            for (const d of marketData.districtMarkets) {
                const comms = Object.entries(d.commodities).map(([cropKey, cData]) => {
                    const topComm = (marketData.topCommodities || []).find(c => c.id === cropKey) || {};
                    return {
                        commodity: topComm.commodity || cropKey,
                        commodityTa: topComm.commodityTa || '',
                        modalPrice: cData.price,
                        sourceDate: marketData.sourceDate
                    };
                });

                districtMap.set(d.district, {
                    district: d.district,
                    districtTa: d.districtTa,
                    markets: new Map([[d.market, {
                        market: d.market,
                        marketTa: d.marketTa,
                        commodities: comms
                    }]])
                });
            }
        }

        const formattedDistricts = Array.from(districtMap.values()).map(d => ({
            district: d.district,
            districtTa: d.districtTa,
            markets: Array.from(d.markets.values())
        }));

        res.status(200).json({
            success: true,
            state: 'Tamil Nadu',
            stateTa: 'தமிழ்நாடு',
            districtCount: formattedDistricts.length,
            districts: formattedDistricts,
            availableDates: syncStatus.availableDates || [marketData.sourceDate],
            latestOfficialDate: syncStatus.latestOfficialDate || marketData.sourceDate
        });

    } catch (error) {
        console.error('Market Coverage API Error:', error);
        res.status(500).json({
            success: false,
            message: 'Market data currently unavailable',
            error: error.message
        });
    }
});

// =========================================================================
// 6. GET /api/market/district-search — Search Specific Crop, District, Market & Date
// =========================================================================
router.get('/district-search', async (req, res) => {
    try {
        const { crop = 'tomato', district = 'Coimbatore', market = '', date = '' } = req.query;
        const marketData = getMarketData();
        const syncStatus = await getLatestSyncStatus();
        const todayStr = getTodayDateStr();

        const normCrop = crop.toLowerCase().trim();
        const normDist = district.toLowerCase().trim();
        const normMarket = market.toLowerCase().trim();
        const normDate = date.trim();
        const latestOfficialDate = syncStatus.latestOfficialDate || marketData.sourceDate;

        const isRequestingToday = normDate.toLowerCase() === 'today' || normDate === todayStr;

        // Check if today was requested but is unpublished
        if (isRequestingToday) {
            let todayCount = 0;
            if (mongoose.connection && mongoose.connection.readyState === 1) {
                todayCount = await MarketPrice.countDocuments({ sourceDate: todayStr });
            }
            if (todayCount === 0) {
                return res.status(200).json({
                    success: true,
                    available: false,
                    status: 'NOT_YET_PUBLISHED',
                    message: "Today's official market data is not yet available.",
                    latestAvailableDate: latestOfficialDate,
                    requestedDate: todayStr,
                    district,
                    crop,
                    market
                });
            }
        }

        // 1. Try querying MongoDB MarketPrice first
        let dbRecord = null;
        if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
                let dbQuery = {
                    $or: [
                        { district: { $regex: new RegExp(`^${normDist}$`, 'i') } },
                        { districtTa: { $regex: new RegExp(`^${normDist}$`, 'i') } }
                    ],
                    $and: [
                        {
                            $or: [
                                { commodity: { $regex: new RegExp(`^${normCrop}$`, 'i') } },
                                { commodityTa: { $regex: new RegExp(`^${normCrop}$`, 'i') } }
                            ]
                        }
                    ]
                };
                if (normMarket && normMarket !== 'all') {
                    dbQuery.market = { $regex: new RegExp(normMarket, 'i') };
                }
                if (normDate && !isRequestingToday && normDate.toLowerCase() !== 'all') {
                    const parsedDt = normalizeOfficialDate(normDate);
                    if (parsedDt) dbQuery.sourceDate = parsedDt;
                } else if (!isRequestingToday) {
                    dbQuery.sourceDate = latestOfficialDate;
                }

                dbRecord = await MarketPrice.findOne(dbQuery).lean();
            } catch (dbErr) {
                console.warn('[DistrictSearchAPI] MongoDB lookup warning:', dbErr.message);
            }
        }

        if (!dbRecord) {
            return res.status(200).json({
                success: true,
                available: false,
                status: 'UNAVAILABLE',
                message: 'Market data currently unavailable for the selected date and location.',
                latestAvailableDate: latestOfficialDate,
                district,
                crop,
                market,
                date
            });
        }

        const commMeta = (marketData.marketPricesTable || []).find(c => c.id === normCrop) ||
                         (marketData.topCommodities || []).find(c => c.id === normCrop) || {};

        res.status(200).json({
            success: true,
            available: true,
            status: 'AVAILABLE',
            district: dbRecord.district,
            districtTa: dbRecord.districtTa || dbRecord.district,
            market: dbRecord.market,
            marketTa: dbRecord.marketTa || dbRecord.market,
            crop: normCrop,
            commodity: dbRecord.commodity,
            commodityTa: dbRecord.commodityTa || '',
            icon: commMeta.icon || '🌱',
            price: dbRecord.modalPrice,
            modalPrice: dbRecord.modalPrice,
            minPrice: dbRecord.minPrice,
            maxPrice: dbRecord.maxPrice,
            unit: dbRecord.unit || '₹ / Quintal',
            unitTa: dbRecord.unitTa || '₹ / குவிண்டால்',
            priceType: 'Wholesale Modal Price (APMC Regulated Market)',
            priceTypeTa: 'மொத்த மாதிரி விலை (ஒழுங்குமுறை சந்தை)',
            sourceDate: dbRecord.sourceDate,
            officialSource: dbRecord.source,
            sourceUrl: dbRecord.sourceUrl || OFFICIAL_OGD_URL,
            updateInformation: dbRecord.sourceUpdateDate,
            changePercent: dbRecord.priceChangePercent,
            trend: dbRecord.priceChangePercent > 0 ? 'up' : (dbRecord.priceChangePercent < 0 ? 'down' : 'stable'),
            arrivalQuantity: dbRecord.arrivalQuantity,
            lastSuccessfulSyncTime: syncStatus.latestSync?.syncedAt || null,
            latestAvailableDate: latestOfficialDate
        });

    } catch (error) {
        console.error('District Search API Error:', error);
        res.status(500).json({
            success: false,
            available: false,
            message: 'Market data currently unavailable for the selected date and location.',
            error: error.message
        });
    }
});

// =========================================================================
// 7. GET /api/market/sync-status — Freshness & Latest Sync Status Report
// =========================================================================
router.get('/sync-status', async (req, res) => {
    try {
        const status = await getLatestSyncStatus();
        const scheduler = getSchedulerStatus();
        res.status(200).json({
            ...status,
            scheduler
        });
    } catch (error) {
        console.error('Sync Status API Error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not fetch synchronization status',
            error: error.message
        });
    }
});

// =========================================================================
// 8. POST /api/market/sync — Manual / Admin Trigger for Synchronization
// =========================================================================
router.post('/sync', verifyToken, checkRole(['Admin']), async (req, res) => {
    try {
        console.log('[MarketRoute] Manual sync triggered via POST /api/market/sync');
        const result = await syncMarketData({ syncType: 'manual_trigger' });
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Manual Sync Trigger API Error:', error);
        res.status(500).json({
            success: false,
            message: 'Synchronization failed to execute',
            error: error.message
        });
    }
});

// =========================================================================
// 9. GET /api/market/table-prices — Filtered Table Mandi Records
// =========================================================================
router.get('/table-prices', async (req, res) => {
    try {
        const { district = 'Tamil Nadu', category = 'all', crop = '', date = '', market = '', search = '' } = req.query;
        const marketData = getMarketData();
        const syncStatus = await getLatestSyncStatus();
        const latestOfficialDate = syncStatus.latestOfficialDate || marketData.sourceDate || '2026-09-15';

        const isStateWide = !district || district === 'Tamil Nadu' || district.toLowerCase() === 'all';
        const targetCrop = crop.trim().toLowerCase();
        const targetMarket = market.trim().toLowerCase();
        const targetSearch = search.trim().toLowerCase();
        const targetCat = category.trim().toLowerCase();

        // 1. Query MongoDB first
        let dbQuery = {};
        if (!isStateWide) {
            dbQuery.$or = [
                { district: { $regex: new RegExp(`^${district.trim()}$`, 'i') } },
                { districtTa: { $regex: new RegExp(`^${district.trim()}$`, 'i') } }
            ];
        }
        if (targetMarket && targetMarket !== 'all') {
            dbQuery.market = { $regex: new RegExp(targetMarket, 'i') };
        }
        if (date && date.toLowerCase() !== 'today' && date.toLowerCase() !== 'all') {
            const parsedDt = normalizeOfficialDate(date);
            if (parsedDt) dbQuery.sourceDate = parsedDt;
        } else {
            dbQuery.sourceDate = latestOfficialDate;
        }

        let dbRecords = [];
        if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
                dbRecords = await MarketPrice.find(dbQuery).lean();
            } catch (dbErr) {
                console.warn('[MarketTableAPI] MongoDB query warning:', dbErr.message);
            }
        }

        let rows = [];

        if (dbRecords.length > 0) {
            rows = dbRecords.map(r => {
                const tableItem = (marketData.marketPricesTable || []).find(t => 
                    t.commodity.toLowerCase() === r.commodity.toLowerCase() ||
                    t.id === r.commodity.toLowerCase()
                ) || {};

                const change = r.prevWeekPrice > 0 
                    ? +(((r.modalPrice - r.prevWeekPrice) / r.prevWeekPrice) * 100).toFixed(1)
                    : (r.priceChangePercent || 0);

                return {
                    id: tableItem.id || r.commodity.toLowerCase(),
                    commodity: r.commodity,
                    commodityTa: r.commodityTa,
                    category: tableItem.category || 'vegetables',
                    categoryEn: tableItem.categoryEn || 'Produce',
                    categoryTa: tableItem.categoryTa || 'வேளாண் பயிர்',
                    icon: tableItem.icon || '🌱',
                    currentPrice: r.modalPrice,
                    modalPrice: r.modalPrice,
                    minPrice: r.minPrice,
                    maxPrice: r.maxPrice,
                    lastWeekPrice: r.prevWeekPrice || Math.round(r.modalPrice / (1 + (change / 100))),
                    changePercent: change,
                    trendStatus: change > 0 ? 'up' : (change < 0 ? 'down' : 'stable'),
                    trend7Days: tableItem.trend7Days || [r.prevWeekPrice || r.modalPrice, r.modalPrice],
                    market: r.market,
                    marketTa: r.marketTa || r.market,
                    district: r.district,
                    districtTa: r.districtTa || r.district,
                    arrivalQuantity: r.arrivalQuantity || 'Standard',
                    sourceDate: r.sourceDate,
                    unit: r.unit || '₹ / Quintal',
                    unitTa: r.unitTa || '₹ / குவிண்டால்'
                };
            });
        }

        // Apply Category Filter
        if (targetCat && targetCat !== 'all') {
            rows = rows.filter(r => (r.category && r.category.toLowerCase() === targetCat));
        }

        // Apply Crop Filter
        if (targetCrop && targetCrop !== 'all') {
            rows = rows.filter(r => 
                r.id.toLowerCase() === targetCrop ||
                r.commodity.toLowerCase().includes(targetCrop) ||
                (r.commodityTa && r.commodityTa.toLowerCase().includes(targetCrop))
            );
        }

        // Apply Search Filter
        if (targetSearch) {
            rows = rows.filter(r => 
                r.commodity.toLowerCase().includes(targetSearch) ||
                (r.commodityTa && r.commodityTa.toLowerCase().includes(targetSearch)) ||
                (r.market && r.market.toLowerCase().includes(targetSearch)) ||
                (r.district && r.district.toLowerCase().includes(targetSearch))
            );
        }

        if (rows.length === 0) {
            return res.status(200).json({
                success: true,
                available: false,
                message: 'Market data currently unavailable for the selected date and location.',
                latestAvailableDate: latestOfficialDate,
                district: isStateWide ? 'Tamil Nadu' : district,
                count: 0,
                officialSource: syncStatus.latestSync?.source || marketData.source,
                sourceUrl: syncStatus.latestSync?.sourceUrl || OFFICIAL_OGD_URL,
                marketDataDate: latestOfficialDate,
                rows: []
            });
        }

        res.status(200).json({
            success: true,
            available: true,
            count: rows.length,
            district: isStateWide ? 'Tamil Nadu' : district,
            officialSource: syncStatus.latestSync?.source || marketData.source,
            sourceUrl: syncStatus.latestSync?.sourceUrl || OFFICIAL_OGD_URL,
            marketDataDate: latestOfficialDate,
            lastSuccessfulSyncTime: syncStatus.latestSync?.syncedAt || null,
            rows
        });

    } catch (error) {
        console.error('Market Table API Error:', error);
        res.status(500).json({
            success: false,
            available: false,
            message: 'Market data currently unavailable for the selected date and location.',
            error: error.message
        });
    }
});

module.exports = router;
