const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
// 💡 ไม่ต้อง require authMiddleware ถ้าไม่จำเป็น

// ✅ Route สาธารณะ: ลบ Middleware ที่ต้องการ Token ออก
router.get('/', categoryController.getAllCategories); // นี่คือสิ่งที่ต้องการ

module.exports = router;