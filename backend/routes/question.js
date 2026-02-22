const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
// 👇 Change this line 👇
const { authMiddleware } = require('../middlewares/authMiddleware'); // Change from { protect }
// GET /api/questions/:positionId
router.get('/:positionId', authMiddleware, questionController.getQuestionsByPosition); // 👈 Change here

// GET /api/questions/bank/:role
router.get('/bank/:role', authMiddleware, questionController.getQuestionBankByRole); // 👈 Change here

// GET /api/questions/item/:questionId
router.get('/item/:questionId', authMiddleware, questionController.getSingleQuestionById); // 👈 Change here

module.exports = router;