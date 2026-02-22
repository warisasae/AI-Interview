// routes/user.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const feedbackController = require('../controllers/feedbackController');
// 👇 แก้ไขบรรทัดนี้ 👇
const { authMiddleware } = require('../middlewares/authMiddleware'); // เปลี่ยน protect เป็น authMiddleware
const upload = require('../config/multerConfig');

// GET /api/user/me -> ดึงข้อมูลโปรไฟล์ผู้ใช้ที่ล็อกอินอยู่
router.get('/me', authMiddleware, userController.getUserProfile); // 👈 แก้ไข protect

// PUT /api/user/profile -> อัปเดตข้อมูลโปรไฟล์
router.put('/profile', authMiddleware, upload.single('profilePicture'), userController.updateUserProfile); // 👈 แก้ไข protect

// POST /api/user/change-password -> เปลี่ยนรหัสผ่าน
router.post('/change-password', authMiddleware, userController.changePassword); // 👈 แก้ไข protect

// DELETE /api/user/account -> ลบบัญชีผู้ใช้
router.delete('/account', authMiddleware, userController.deleteAccount); // 👈 แก้ไข protect

router.post('/feedback', authMiddleware, feedbackController.submitFeedback);

module.exports = router;