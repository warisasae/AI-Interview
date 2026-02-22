// jobPosition.js (แก้ไขแล้ว)

const express = require('express');
const router = express.Router();
const jobPositionController = require('../controllers/jobPositionController');
const { authMiddleware } = require('../middlewares/authMiddleware');

// 1. Static Route ต้องอยู่ก่อนเสมอ (ถูกต้อง)
// GET /api/positions/careers
router.get('/careers', jobPositionController.getCareerPaths);

// 2. ⭐️ [แก้ไข] Dynamic Route ที่เฉพาะเจาะจง (สำหรับ Category)
// ทำให้ Path ชัดเจนขึ้น และต้องอยู่ก่อน Route /:id
// GET /api/positions/by-category/:categoryId
router.get('/by-category/:categoryId', authMiddleware, jobPositionController.getPositionsByCategory); 

// 3. ⭐️ [แก้ไข] Dynamic Route ทั่วไป (สำหรับ ID)
// ควรอยู่เกือบสุดท้าย เพื่อดักจับ ID
// GET /api/positions/:id
router.get('/:id', jobPositionController.getPositionDetails);

// ❌ [ลบ] บรรทัดเดิมนี้ออก เพราะเราย้ายไปเป็น /by-category/:categoryId แล้ว
// router.get('/:categoryId', authMiddleware, jobPositionController.getPositionsByCategory); 

module.exports = router;