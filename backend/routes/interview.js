// backend/routes/interview.js 

const express = require('express');
const router = express.Router();
const interviewController = require('../controllers/interviewController'); 
// 👇 Change this line 👇
const { authMiddleware } = require('../middlewares/authMiddleware');

// POST /api/interview/start
router.post('/start', authMiddleware, interviewController.startInterview); // 👈 Change here

// GET /api/interview/:sessionId/question
router.get('/:sessionId/question', authMiddleware, interviewController.getFirstQuestion); // 👈 Change here

// POST /api/interview/answer
router.post('/answer', authMiddleware, interviewController.sendAnswer); // 👈 Change here

// GET /api/interview/:sessionId/summary
router.get('/:sessionId/summary', authMiddleware, interviewController.getInterviewSummary); // 👈 Change here

module.exports = router;