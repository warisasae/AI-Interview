// 🎯 [แก้ไข] นำเข้า Model ที่จำเป็นทั้งหมด
const { InterviewSession, JobPosition, Category, Answer, Question, User } = require('../models'); 
const { Op, Sequelize } = require('sequelize'); 

/**
 * GET /api/history - ดึงประวัติการสัมภาษณ์ทั้งหมดของผู้ใช้ที่ล็อกอิน
 */
const getInterviewHistory = async (req, res) => {
    try {
        const userId = req.user.id; 

        // 1. ดึงประวัติการสัมภาษณ์แบบ Session (ส่วนนี้ดูถูกต้องแล้ว)
        const sessions = await InterviewSession.findAll({
            where: { userId: userId, status: 'COMPLETED' },
            include: [{
                model: JobPosition, 
                as: 'position', 
                attributes: ['title'],
                include: [{
                    model: Category, 
                    as: 'category', 
                    attributes: ['name']
                }]
            }],
            attributes: ['id', 'jobTitle', 'status', 'createdAt', 'overallScore', 'overallStatus'], 
            order: [['createdAt', 'DESC']], 
        });

        // 2. 🎯 ดึงประวัติคำตอบคำถามเดี่ยว (Single Question Analysis)
        const singleAnswers = await Answer.findAll({
            where: { 
                userId: userId, 
                analysisId: { [Op.not]: null } 
            },
            attributes: ['analysisId', 'answerText', 'createdAt', 'analysisResult'], 
            include: [{ 
                model: Question, 
                // ⭐️ [แก้ไข 1] ต้องใส่ Alias ให้ตรงกับ Model Answer.js (ถ้ามี)
                as: 'Question', 
                // ⭐️ [แก้ไข 2] ลบ 'role' ออก เพราะไม่มีในตารางแล้ว
                attributes: ['content', 'type', 'positionId'], 
                required: true,
                
                include: [{
                    model: JobPosition, 
                    as: 'JobPosition', // (อันนี้ถูกต้อง)
                    // ⭐️ [แก้ไข 3] ดึง 'title' มาใช้แทน 'id'
                    attributes: ['title'], 
                    
                    include: [{
                        model: Category,
                        as: 'category', // (อันนี้ถูกต้อง)
                        attributes: ['name']
                    }]
                }]
            }],
            order: [['createdAt', 'DESC']],
        });

        // 3. [Mapping & รวมข้อมูล]
        
        // 3a. Mapping Session History (ส่วนนี้ OK)
        const sessionHistory = sessions.map(s => ({
            id: s.id,
            type: 'session',
            score: s.overallScore,
            status: s.overallStatus,
            date: s.createdAt,
            path: `/interview/${s.id}/summary`,
            jobTitle: s.jobTitle, 
            position: s.position 
        }));
        
        // 3b. Mapping Single Question History
        const singleQHistory = singleAnswers.map(a => {
            const analysisResult = a.analysisResult || {};
            const subScores = analysisResult.subScores || [];
            let score = null;
            if (subScores.length > 0) {
                const total = subScores.reduce((sum, s) => sum + (s.score || 0), 0);
                score = Math.round(total / (subScores.length * 5) * 100); 
            }

            const categoryName = a.Question?.JobPosition?.category?.name || 'ไม่ระบุสายงาน';
            // ⭐️ [แก้ไข 4] เปลี่ยนไปดึง 'title' จาก JobPosition ที่ซ้อนอยู่
            const roleName = a.Question?.JobPosition?.title || 'คำถามเดี่ยว';

            // ⭐️ [แก้ไข 5] เปลี่ยนเงื่อนไขการตรวจสอบ
            const titlePrefix = (roleName && roleName !== 'คำถามเดี่ยว') 
                ? `${categoryName} / ${roleName}` 
                : 'คำถามเดี่ยว';

            return {
                  id: a.analysisId,
                // ⭐️ [แก้ไข 6] ใช้ Optional Chaining (?) เผื่อ Question เป็น null
                title: `${titlePrefix}: ${a.Question?.content || 'ไม่พบเนื้อหาคำถาม'}`,
                type: 'single_question',
                score: score,
                status: score ? (score >= 60 ? 'PASS' : 'FAIL') : 'N/A', 
                date: a.createdAt,
                path: `/analysis-result/${a.analysisId}`
            };
        });

        // 3c. รวมและจัดเรียงตามวันที่ล่าสุด
        const combinedHistory = [...sessionHistory, ...singleQHistory].sort((a, b) => new Date(b.date) - new Date(a.date));

        res.status(200).json(combinedHistory);

    } catch (error) {
        // ⭐️ [แก้ไข 7] เพิ่ม .stack เพื่อให้เห็นรายละเอียด Error มากขึ้น
        console.error("Error fetching interview history:", error.stack);
        res.status(500).json({ message: "Failed to fetch interview history.", error: error.message });
    }
};

module.exports = { getInterviewHistory };