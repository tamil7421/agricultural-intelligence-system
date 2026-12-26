const jwt = require('jsonwebtoken');
const SystemModule = require('../models/SystemModule');
const { getJwtSecret } = require('../config/jwtConfig');

const CORE_MODULE_KEYS = ['admin-dashboard', 'system-administration', 'system-settings'];

/**
 * Reusable backend runtime middleware for module access enforcement.
 * Checks module existence, status (Active, Disabled, Maintenance, Draft, Archived),
 * and role-based permissions (farmerAccess, adminAccess).
 * 
 * @param {string} moduleKey - The unique key matching SystemModule.moduleKey
 */
const checkModuleAccess = (moduleKey) => {
    return async (req, res, next) => {
        try {
            // Core administrative modules are strictly protected from lockout
            if (CORE_MODULE_KEYS.includes(moduleKey)) {
                return next();
            }

            // Retrieve module configuration from registry
            const moduleDoc = await SystemModule.findOne({ moduleKey });
            
            // If module is not registered in the catalog, fail safely
            if (!moduleDoc) {
                console.warn(`[ModuleEnforcement] Unregistered module accessed: ${moduleKey}`);
                return res.status(404).json({
                    success: false,
                    error: 'MODULE_NOT_FOUND',
                    message: `System module "${moduleKey}" is not registered in the module catalog.`
                });
            }

            // 1. Module Status Verification
            if (moduleDoc.status === 'Disabled') {
                return res.status(423).json({
                    success: false,
                    error: 'MODULE_DISABLED',
                    message: `The module "${moduleDoc.name}" has been disabled by the system administrator.`,
                    module: {
                        key: moduleDoc.moduleKey,
                        name: moduleDoc.name,
                        status: 'Disabled'
                    }
                });
            }

            if (moduleDoc.status === 'Maintenance') {
                return res.status(503).json({
                    success: false,
                    error: 'MODULE_MAINTENANCE',
                    message: `The module "${moduleDoc.name}" is currently undergoing scheduled maintenance. Please check back shortly.`,
                    module: {
                        key: moduleDoc.moduleKey,
                        name: moduleDoc.name,
                        status: 'Maintenance'
                    }
                });
            }

            if (moduleDoc.status === 'Draft') {
                return res.status(403).json({
                    success: false,
                    error: 'MODULE_DRAFT',
                    message: `The module "${moduleDoc.name}" is in draft status and not available for operational use.`,
                    module: {
                        key: moduleDoc.moduleKey,
                        name: moduleDoc.name,
                        status: 'Draft'
                    }
                });
            }

            if (moduleDoc.status === 'Archived') {
                return res.status(410).json({
                    success: false,
                    error: 'MODULE_ARCHIVED',
                    message: `The module "${moduleDoc.name}" has been archived and is no longer accessible.`,
                    module: {
                        key: moduleDoc.moduleKey,
                        name: moduleDoc.name,
                        status: 'Archived'
                    }
                });
            }

            // Status is 'Active' - check role-based access permissions
            // Safely inspect authentication token if provided
            let userRole = req.user?.role;
            if (!userRole) {
                const authHeader = req.headers.authorization || req.headers['x-auth-token'];
                if (authHeader) {
                    try {
                        const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
                        const decoded = jwt.verify(token, getJwtSecret());
                        userRole = decoded.user?.role || decoded.role;
                    } catch (tokenErr) {
                        // Let downstream authentication middleware handle invalid token if endpoint is protected
                    }
                }
            }

            if (userRole) {
                const isFarmer = userRole.toLowerCase() === 'farmer';
                const isAdmin = userRole.toLowerCase() === 'admin';

                if (isFarmer && moduleDoc.farmerAccess === false) {
                    return res.status(403).json({
                        success: false,
                        error: 'MODULE_ACCESS_DENIED',
                        message: `Access to "${moduleDoc.name}" is restricted for Farmer accounts by system policy.`,
                        module: {
                            key: moduleDoc.moduleKey,
                            name: moduleDoc.name
                        }
                    });
                }

                if (isAdmin && moduleDoc.adminAccess === false && !moduleDoc.isCore) {
                    return res.status(403).json({
                        success: false,
                        error: 'MODULE_ACCESS_DENIED',
                        message: `Access to "${moduleDoc.name}" is restricted for Admin accounts by system policy.`,
                        module: {
                            key: moduleDoc.moduleKey,
                            name: moduleDoc.name
                        }
                    });
                }
            }

            // All checks passed
            next();
        } catch (err) {
            console.error(`[ModuleEnforcement] Error evaluating module access for ${moduleKey}:`, err);
            return res.status(503).json({
                success: false,
                error: 'MODULE_ENFORCEMENT_ERROR',
                message: 'System module security check encountered an unexpected error.'
            });
        }
    };
};

module.exports = {
    checkModuleAccess,
    CORE_MODULE_KEYS
};
