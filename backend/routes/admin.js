const express = require('express');
const router = express.Router();

// Import Controllers
const adminController = require('../controllers/adminController');
const dashboardController = require('../controllers/dashboardController');
const userController = require('../controllers/userController');
const questionController = require('../controllers/questionController');
const positionController = require('../controllers/jobPositionController'); 
const analysisController = require('../controllers/analysisController');
const careerInfoController = require('../controllers/careerInfoController');
const feedbackController = require('../controllers/feedbackController');

// Import Middlewares
// const { adminAuthMiddleware } = require('../middlewares/adminMiddleware'); // ⭐️ (ลบบรรทัดนี้)
const { authMiddleware } = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware'); // ⭐️ (เก็บอันนี้ไว้)

// Use Middleware for all admin routes
// (บรรทัดนี้ถูกต้อง และจะทำงานได้เมื่อลบบรรทัดที่ซ้ำซ้อนออก)
router.use(authMiddleware, adminMiddleware);

router.get('/header-data', adminController.getAdminHeaderData);

// --- Dashboard Routes ---
router.get('/dashboard/summary', dashboardController.getDashboardStats);
router.get('/dashboard/interview-chart', dashboardController.getLineChartData);
router.get('/dashboard/position-chart', dashboardController.getPieChartData);
router.get('/dashboard/recent-interviews', dashboardController.getRecentInterviews);
router.get('/dashboard/top-questions', dashboardController.getTopQuestions);

// --- User Management Routes ---
router.get('/users', userController.getAllUsers);         // ✔️
router.get('/users/summary', userController.getUserSummary); // ✔️
router.get('/users/export', userController.exportUsersCSV); // 🆕
router.get('/users/:id', userController.getUserDetails);   // ✔️
router.post('/users', userController.createUser);         // 🆕
router.put('/users/:id', userController.updateUser);       // 🆕
router.delete('/users/:id', userController.deleteUser);   // 🆕

// --- Question Management Routes ---
router.get('/questions', questionController.getAllQuestions);
router.get('/questions/meta', questionController.getQuestionMeta);
router.post('/questions', questionController.createQuestion);
router.put('/questions/:id', questionController.updateQuestion);
router.delete('/questions/:id', questionController.deleteQuestion);

// --- Job & Position Management Routes --- // 👈 เพิ่ม 7 Routes ใหม่
router.get('/positions', positionController.getAllPositionsAdmin);
router.get('/positions/meta', positionController.getPositionMetaAdmin);
router.post('/positions', positionController.createPositionAdmin);
router.put('/positions/:id', positionController.updatePositionAdmin);
router.delete('/positions/:id', positionController.deletePositionAdmin);
router.post('/positions/:id/assign-questions', positionController.assignQuestionsToPositionAdmin);
router.get('/positions/export', positionController.exportPositionsCSVAdmin);

// --- Answer Analysis Routes (สำหรับ Admin) --- 

// 🛡️ เพิ่ม Middleware เข้าไปในทุกบรรทัด
router.get('/analysis', analysisController.getAnalysisRecords); // ✅ ถูก
router.get('/analysis/summary', analysisController.getAnalysisSummary); // ✅ ถูก
router.get('/analysis/export', analysisController.exportAnalysisCSV); // ✅ ถูก
router.get('/analysis/:id', analysisController.getSingleRecordDetails); // ✅ ถูก
router.put('/analysis/:id', analysisController.updateAnalysis); // ✅ ถูก
router.delete('/analysis/:id', analysisController.deleteRecord); // ✅ ถูก

// --- Career Info Routes --- // 👈 [2] เพิ่ม 3 Routes นี้
router.get('/career/categories', careerInfoController.getCategoriesWithPositions); // รายการซ้ายทั้งหมด
router.get('/career/position/:id', careerInfoController.getPositionDetails);        // รายละเอียดตำแหน่งงาน
router.get('/career/export-pdf/:id', careerInfoController.exportPositionPDF);      // Export PDF

// --- Feedback Management Routes --- // 👈 [2] เพิ่ม 5 Routes นี้
router.get('/feedback', feedbackController.getFeedbacks);
router.get('/feedback/summary', feedbackController.getFeedbackSummary);
router.put('/feedback/:id', feedbackController.updateFeedbackStatus);
router.delete('/feedback/:id', feedbackController.deleteFeedback);
router.get('/feedback/export', feedbackController.exportFeedbackCSV);
module.exports = router;