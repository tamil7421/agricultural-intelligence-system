const User = require('../models/User');
const AdminAuditLog = require('../models/AdminAuditLog');
const { logActivity } = require('../utils/activityLogger');
const { recordSecurityEvent, getClientIp } = require('./securityEventService');

const VALID_ROLES = ['Farmer', 'Admin', 'Agriculture Officer', 'Researcher', 'Other'];

// Mutex queue to guarantee atomic concurrency protection for role demotions and deletions
let roleGovernanceMutex = Promise.resolve();

async function withRoleLock(fn) {
    let release;
    const lock = new Promise(resolve => release = resolve);
    const prev = roleGovernanceMutex;
    roleGovernanceMutex = lock;
    await prev;
    try {
        return await fn();
    } finally {
        release();
    }
}

/**
 * Checks whether an administrator can be safely demoted or deleted.
 * Protects against removing or demoting the final Administrator.
 */
async function canDemoteOrDeleteAdmin(targetUserId) {
    const user = await User.findById(targetUserId);
    if (!user) {
        return { allowed: false, status: 404, message: 'User not found.' };
    }

    if (user.role === 'Admin') {
        const otherAdminsCount = await User.countDocuments({
            role: 'Admin',
            _id: { $ne: targetUserId }
        });

        if (otherAdminsCount < 1) {
            return {
                allowed: false,
                status: 400,
                message: 'CRITICAL: Cannot demote or delete the final Admin account.'
            };
        }
    }

    return { allowed: true, user };
}

/**
 * Unified role change handler for all administrative user endpoints.
 */
async function changeUserRole({
    actor,
    req,
    targetUserId,
    newRole
}) {
    return withRoleLock(async () => {
        if (!VALID_ROLES.includes(newRole)) {
            return {
                success: false,
                status: 400,
                message: `Invalid role specified. Must be one of: ${VALID_ROLES.join(', ')}`
            };
        }

        const check = await canDemoteOrDeleteAdmin(targetUserId);
        if (!check.allowed && newRole !== 'Admin') {
            const ipAddress = getClientIp(req);
            // Record blocked attempt in AdminAuditLog
            await AdminAuditLog.create({
                actorId: actor?._id || null,
                actorName: actor?.name || 'System Administrator',
                actorRole: actor?.role || 'Admin',
                action: 'ROLE_DEMOTION_BLOCKED',
                targetType: 'User',
                targetId: String(targetUserId),
                targetName: check.user?.name || '',
                previousValues: { role: 'Admin' },
                newValues: { attemptedRole: newRole },
                ipAddress,
                createdAt: new Date()
            });

            // Record SecurityEvent
            await recordSecurityEvent({
                eventType: 'ROLE_CHANGE_BLOCKED',
                severity: 'High',
                actorId: actor?._id,
                actorRole: actor?.role,
                actorEmail: actor?.email,
                targetUserId: check.user?._id,
                targetEmail: check.user?.email,
                req,
                status: 'Blocked',
                reason: 'Cannot demote the final Admin account.',
                metadata: { attemptedRole: newRole }
            });

            return {
                success: false,
                status: check.status,
                message: check.message
            };
        }

        const targetUser = check.user || await User.findById(targetUserId);
        if (!targetUser) {
            return { success: false, status: 404, message: 'User not found.' };
        }

        const previousRole = targetUser.role;
        targetUser.role = newRole;
        await targetUser.save();

        const ipAddress = getClientIp(req);

        // Record structured AdminAuditLog
        await AdminAuditLog.create({
            actorId: actor?._id || null,
            actorName: actor?.name || 'System Administrator',
            actorRole: actor?.role || 'Admin',
            action: 'USER_ROLE_CHANGED',
            targetType: 'User',
            targetId: String(targetUser._id),
            targetName: targetUser.name,
            previousValues: { role: previousRole },
            newValues: { role: newRole },
            ipAddress,
            createdAt: new Date()
        });

        // Record SecurityEvent
        await recordSecurityEvent({
            eventType: 'ROLE_CHANGE_SUCCESS',
            severity: 'Medium',
            actorId: actor?._id,
            actorRole: actor?.role,
            actorEmail: actor?.email,
            targetUserId: targetUser._id,
            targetEmail: targetUser.email,
            req,
            status: 'Success',
            reason: `Role changed from ${previousRole} to ${newRole}`,
            metadata: { previousRole, newRole }
        });

        // Backwards compatibility with dashboard activity logs
        await logActivity(req, {
            module: 'User Management',
            action: `Admin changed role of ${targetUser.name} to ${newRole}`,
            status: 'Success'
        });

        return {
            success: true,
            user: targetUser,
            message: 'User role updated successfully.'
        };
    });
}

/**
 * Unified user deletion handler with final-Admin protection.
 */
async function deleteUser({
    actor,
    req,
    targetUserId
}) {
    return withRoleLock(async () => {
        const check = await canDemoteOrDeleteAdmin(targetUserId);
        if (!check.allowed) {
            const ipAddress = getClientIp(req);
            // Record blocked attempt
            await AdminAuditLog.create({
                actorId: actor?._id || null,
                actorName: actor?.name || 'System Administrator',
                actorRole: actor?.role || 'Admin',
                action: 'USER_DELETION_BLOCKED',
                targetType: 'User',
                targetId: String(targetUserId),
                targetName: check.user?.name || '',
                previousValues: { role: 'Admin' },
                newValues: null,
                ipAddress,
                createdAt: new Date()
            });

            await recordSecurityEvent({
                eventType: 'USER_DELETION_BLOCKED',
                severity: 'High',
                actorId: actor?._id,
                actorRole: actor?.role,
                actorEmail: actor?.email,
                targetUserId: check.user?._id,
                targetEmail: check.user?.email,
                req,
                status: 'Blocked',
                reason: 'Cannot delete the final Admin account.'
            });

            return {
                success: false,
                status: check.status,
                message: check.message
            };
        }

        const targetUser = check.user;
        const deletedName = targetUser.name;
        const deletedRole = targetUser.role;
        await User.deleteOne({ _id: targetUser._id });

        const ipAddress = getClientIp(req);

        // Record structured AdminAuditLog
        await AdminAuditLog.create({
            actorId: actor?._id || null,
            actorName: actor?.name || 'System Administrator',
            actorRole: actor?.role || 'Admin',
            action: 'USER_DELETED',
            targetType: 'User',
            targetId: String(targetUser._id),
            targetName: deletedName,
            previousValues: { role: deletedRole, name: deletedName },
            newValues: null,
            ipAddress,
            createdAt: new Date()
        });

        // Record SecurityEvent
        await recordSecurityEvent({
            eventType: 'USER_DELETION_SUCCESS',
            severity: 'Medium',
            actorId: actor?._id,
            actorRole: actor?.role,
            actorEmail: actor?.email,
            targetUserId: targetUser._id,
            req,
            status: 'Success',
            reason: `Admin deleted user ${deletedName} (${deletedRole})`
        });

        await logActivity(req, {
            module: 'User Management',
            action: `Admin deleted user account: ${deletedName}`,
            status: 'Success'
        });

        return {
            success: true,
            message: 'User deleted successfully.'
        };
    });
}

module.exports = {
    VALID_ROLES,
    canDemoteOrDeleteAdmin,
    changeUserRole,
    deleteUser
};
