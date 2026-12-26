const SystemModule = require('../models/SystemModule');
const AdminAuditLog = require('../models/AdminAuditLog');

const INITIAL_SYSTEM_MODULES = [
  {
    moduleKey: 'admin-dashboard',
    name: 'Admin Dashboard',
    description: 'Administrative management overview, real-time KPI metrics, and system telemetry.',
    route: '/admin',
    icon: '🏠',
    category: 'System & Administration',
    farmerAccess: false,
    adminAccess: true,
    status: 'Active',
    isCore: true,
    isBuiltIn: true,
    sortOrder: 0
  },
  {
    moduleKey: 'weather-updates',
    name: 'Weather Updates',
    description: 'Real-time weather conditions, 7-day forecast, and agricultural weather alerts.',
    route: '/weather',
    icon: '☀️',
    category: 'Advisory & Weather',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 1
  },
  {
    moduleKey: 'crop-recommendation',
    name: 'Crop Recommendation',
    description: 'AI-based crop suggestions based on soil parameters, weather conditions, and seasonal trends.',
    route: '/crop-recommendation',
    icon: '🌱',
    category: 'Crop & Advisory',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 2
  },
  {
    moduleKey: 'market-insights',
    name: 'Market & Price Insights',
    description: 'Live mandi market prices across Tamil Nadu, district price comparisons, and commodity trends.',
    route: '/market',
    icon: '📊',
    category: 'Market & Trade',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 3
  },
  {
    moduleKey: 'govt-schemes',
    name: 'Government Schemes',
    description: 'Central and Tamil Nadu state agricultural schemes, eligibility criteria, and application links.',
    route: '/schemes',
    icon: '🏛️',
    category: 'Finance & Schemes',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 4
  },
  {
    moduleKey: 'fertilizer-recommendation',
    name: 'Fertilizer Recommendation',
    description: 'Precise NPK nutrient calculations and organic vs chemical fertilizer recommendations.',
    route: '/fertilizer-recommendation',
    icon: '🧪',
    category: 'Crop & Advisory',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 5
  },
  {
    moduleKey: 'ai-assistant',
    name: 'AI Assistant',
    description: 'Bilingual (Tamil/English) agronomic AI assistant for instant farming advice.',
    route: '/ai-assistant',
    icon: '🤖',
    category: 'AI & Support',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 6
  },
  {
    moduleKey: 'crop-disease-detector',
    name: 'Crop Disease Detector',
    description: 'AI plant leaf disease detection with symptoms, causes, remedies, and organic treatments.',
    route: '/detection',
    icon: '🌿',
    category: 'Disease & Protection',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 7
  },
  {
    moduleKey: 'product-recommendation',
    name: 'Product Recommendation',
    description: 'Verified agricultural inputs, fertilizers, bio-pesticides, and equipment recommendations.',
    route: '/products',
    icon: '🛒',
    category: 'Products & Inputs',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 8
  },
  {
    moduleKey: 'smart-farmer-report',
    name: 'Smart Farmer Report',
    description: 'Comprehensive agronomic report generator with PDF download, Excel export, and printing.',
    route: '/report',
    icon: '📋',
    category: 'Reports & Analytics',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 9
  },
  {
    moduleKey: 'system-administration',
    name: 'System Administration',
    description: 'Centralized platform governance, user administration, module analytics, and configuration.',
    route: '/admin/system-admin',
    icon: '⚙️',
    category: 'System & Administration',
    farmerAccess: false,
    adminAccess: true,
    status: 'Active',
    isCore: true,
    isBuiltIn: true,
    sortOrder: 10
  },
  {
    moduleKey: 'system-settings',
    name: 'System Settings',
    description: 'Platform system preferences, automated sync settings, notifications, and diagnostics.',
    route: '/admin/settings',
    icon: '🔧',
    category: 'System & Administration',
    farmerAccess: false,
    adminAccess: true,
    status: 'Active',
    isCore: true,
    isBuiltIn: true,
    sortOrder: 11
  },
  {
    moduleKey: 'crop-nutrient-management',
    name: 'Crop & Nutrient Management',
    description: 'Unified crop recommendation, soil nutrient profiling, and NPK fertilizer advisory workspace.',
    route: '/crop-nutrient-management',
    icon: '🌾',
    category: 'Crop & Advisory',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 12
  },
  {
    moduleKey: 'crop-calendar',
    name: 'Crop Calendar & Activity Planner',
    description: 'Seasonal crop cycle tracking, growth stage milestones, and field activity scheduling.',
    route: '/crop-calendar',
    icon: '📅',
    category: 'Planning & Operations',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 13
  },
  {
    moduleKey: 'harvest-management',
    name: 'Harvest & Post-Harvest Management',
    description: 'Harvest logging, quality grading, storage unit monitoring, and post-harvest loss tracking.',
    route: '/harvest',
    icon: '🧺',
    category: 'Harvest & Storage',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 14
  },
  {
    moduleKey: 'agricultural-waste',
    name: 'Agricultural Waste Management',
    description: 'Farm waste registration, composting batch workflows, and sustainable residue management.',
    route: '/agricultural-waste',
    icon: '♻️',
    category: 'Sustainability & Waste',
    farmerAccess: true,
    adminAccess: true,
    status: 'Active',
    isCore: false,
    isBuiltIn: true,
    sortOrder: 15
  }
];

/**
 * Idempotently initializes verified existing application modules.
 * If a module already exists, its administrator-customized status,
 * permissions, and details are preserved.
 */
async function initSystemModules() {
  let createdCount = 0;
  let existingCount = 0;

  for (const mod of INITIAL_SYSTEM_MODULES) {
    const existing = await SystemModule.findOne({ moduleKey: mod.moduleKey });
    if (!existing) {
      await SystemModule.create(mod);
      createdCount++;
    } else {
      // Sync structural flags without touching user-customized attributes
      let changed = false;
      if (existing.isCore !== mod.isCore) {
        existing.isCore = mod.isCore;
        changed = true;
      }
      if (existing.isBuiltIn !== mod.isBuiltIn) {
        existing.isBuiltIn = mod.isBuiltIn;
        changed = true;
      }
      if (changed) {
        await existing.save();
      }
      existingCount++;
    }
  }

  return { createdCount, existingCount, totalCount: createdCount + existingCount };
}

/**
 * Strips sensitive properties from an object before saving to audit log.
 */
function sanitizeAuditPayload(data) {
  if (!data || typeof data !== 'object') return data;
  const sanitized = { ...data };
  const sensitiveKeys = ['password', 'token', 'jwt', 'secret', 'apikey', 'authorization'];
  
  for (const key of Object.keys(sanitized)) {
    if (sensitiveKeys.some(s => key.toLowerCase().includes(s.toLowerCase()))) {
      delete sanitized[key];
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeAuditPayload(sanitized[key]);
    }
  }
  return sanitized;
}

/**
 * Appends an administrative action record to the AdminAuditLog collection.
 */
async function logAdminAudit(req, { action, targetType = 'SystemModule', targetId = null, targetName = '', previousValues = null, newValues = null }) {
  try {
    const actorId = req?.user?._id || req?.user?.id || null;
    const actorName = req?.user?.name || 'System Administrator';
    const actorRole = req?.user?.role || 'Admin';
    const ipAddress = req?.ip || req?.headers?.['x-forwarded-for'] || req?.connection?.remoteAddress || '127.0.0.1';

    await AdminAuditLog.create({
      actorId,
      actorName,
      actorRole,
      action,
      targetType,
      targetId: targetId ? targetId.toString() : null,
      targetName: targetName || '',
      previousValues: sanitizeAuditPayload(previousValues),
      newValues: sanitizeAuditPayload(newValues),
      ipAddress: String(ipAddress),
      createdAt: new Date()
    });
  } catch (err) {
    console.error('Failed to write AdminAuditLog:', err.message);
  }
}

module.exports = {
  INITIAL_SYSTEM_MODULES,
  initSystemModules,
  logAdminAudit,
  sanitizeAuditPayload
};
