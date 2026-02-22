const express = require('express');
const passport = require('passport');
const jwt = require('jsonwebtoken');
const authController = require('../controllers/authController');

const router = express.Router();

// --- Routes สำหรับการลงทะเบียนและล็อกอินด้วย Email ---
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password/:token', authController.resetPassword);

// --- Routes สำหรับ Google OAuth ---

// 1. เริ่มต้นการ Login ด้วย Google
router.get('/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

// 2. Callback จาก Google (ส่วนที่แก้ไข)
router.get('/google/callback',
    passport.authenticate('google', {
        failureRedirect: `${process.env.FRONTEND_URL}/login?error=google_auth_failed`,
        session: false 
    }),
    (req, res) => {
        // req.user มาจาก passport.js และมีข้อมูลครบถ้วน (รวมถึง role)

        // 1. สร้าง JWT Token
        const token = jwt.sign({ userId: req.user.id, role: req.user.role }, process.env.JWT_SECRET, { expiresIn: '24h' }); // 💡 [ปรับปรุง] ใส่ role ใน token ด้วย

        // 2. ⭐️ [แก้ไข] ส่ง firstName, lastName แยกกัน (เพื่อ Initials)
        const firstName = req.user.firstName || '';
        const lastName = req.user.lastName || '';
        
        // 3. ใช้ชื่อฟิลด์รูปภาพให้ถูกต้อง
        const profilePic = req.user.profilePictureUrl || '';

        // 4. ⭐️ [แก้ไข Redirect URL] ⭐️
        // ส่งข้อมูลที่จำเป็นกลับ Frontend
        const redirectUrl = `${process.env.FRONTEND_URL}/auth/callback?token=${token}&firstName=${encodeURIComponent(firstName)}&lastName=${encodeURIComponent(lastName)}&pic=${encodeURIComponent(profilePic)}&role=${req.user.role}`;

        res.redirect(redirectUrl);
    }
);

// 3. เส้นทางสำหรับการ Logout
router.post('/logout', authController.logout);

module.exports = router;