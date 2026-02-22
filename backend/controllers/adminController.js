// controllers/adminController.js

const { User } = require('../models'); 
const { Op } = require('sequelize');

// ====================================================
// 1. Admin Header Data
// ====================================================

/**
 * [Admin Header] GET /api/admin/header-data
 * Fetches the logged-in admin's profile and notification count.
 */
exports.getAdminHeaderData = async (req, res) => {
    try {
        // req.user is attached by authMiddleware and adminMiddleware
        const adminUser = req.user;

        if (!adminUser) {
            return res.status(401).json({ message: 'Authentication failed.' });
        }

        // 💡 [Note] If you implement a separate Notification model, 
        // fetch the count here. For now, we return a hardcoded value.
        const unreadNotifications = 2; 

        // 🎯 Format data for the frontend header
        const headerData = {
            userName: `${adminUser.firstName || ''} ${adminUser.lastName || ''}`.trim() || 'Admin',
            roleName: adminUser.role === 'admin' ? 'Super Admin' : 'Content Editor', // Use a more descriptive name
            avatarUrl: adminUser.profilePictureUrl || 'YOUR_ALTERNATIVE_IMAGE_URL',
            unreadNotifications: unreadNotifications,
        };

        res.status(200).json(headerData);

    } catch (error) {
        console.error("Error in getAdminHeaderData:", error);
        res.status(500).json({ message: "Server error fetching header data", error: error.message });
    }
};