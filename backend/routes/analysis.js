const express = require('express');
const router = express.Router();

// 🎯 [แก้ไขจุด Import Controller] - ถูกต้องแล้ว
const analysisController = require('../controllers/analysisController'); 

// 👇 [แก้ไขจุด Import Middleware] - กลับไปใช้ Destructuring 👇
const { authMiddleware } = require('../middlewares/authMiddleware'); 

// --- Routes ---

// 1. For Single Question (Question Bank) POST
router.post(
    '/single-question/:questionId',
    authMiddleware, // 👈 [แก้ไข] ใช้ authMiddleware โดยตรง
    analysisController.submitSingleQuestionAnswer 
);

// 2. For fetching Single Question Summary GET
router.get(
    '/summary/:analysisId',
    authMiddleware, // 👈 [แก้ไข] ใช้ authMiddleware โดยตรง
    analysisController.getSingleQuestionAnalysisSummary 
);

// 3. For Polling Session Status GET
router.get(
    '/status/:sessionId',
    authMiddleware, // 👈 [แก้ไข] ใช้ authMiddleware โดยตรง
    analysisController.checkSessionStatus 
);

module.exports = router;