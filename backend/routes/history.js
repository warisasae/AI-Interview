// backend/routes/history.js
const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');
// 👇 Change this line 👇
const { authMiddleware } = require('../middlewares/authMiddleware'); // Change from { protect }

// GET /api/history
router.get('/', authMiddleware, historyController.getInterviewHistory); // 👈 Change here

module.exports = router;