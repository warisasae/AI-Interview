const db = require('../models');
// 🎯 Import Models ทั้งหมดที่จำเป็นสำหรับ Dashboard
const { 
    User, 
    InterviewSession, 
    JobPosition, 
    Category, 
    Question, 
    Answer 
} = db;
const { Op } = db.Sequelize; 
const sequelize = db.sequelize; 

// --- 1. สำหรับการ์ดสถิติ (Summary Cards) ---
exports.getDashboardStats = async (req, res) => {
    try {
        const userCount = await User.count({
            where: { role: { [Op.ne]: 'admin' } }
        });

        const interviewCount = await InterviewSession.count({
    where: { status: 'COMPLETED' } 
});

        const usersWithSessions = await InterviewSession.count({
            distinct: true,
            col: 'userId'
        });
        
        const usageRate = (userCount > 0) ? Math.round((usersWithSessions / userCount) * 100) : 0;
        
        // 1. นับคำถามทั้งหมดในระบบ (Questions Count)
        const questionCount = await Question.count(); 
        
        // 2. คำนวณคะแนนเฉลี่ยรวม (Average Score)
        const avgScoreResult = await InterviewSession.findAll({
            attributes: [
                [sequelize.fn('AVG', sequelize.col('overallScore')), 'average']
            ],
            where: {
                // 👇 [แก้ไข] ใช้เฉพาะสถานะที่ถูกต้องตาม ENUM คือ 'PASS' และ 'FAIL'
                overallStatus: { [Op.in]: ['PASS', 'FAIL'] }, 
                overallScore: { [Op.ne]: null }
            },
            raw: true
        });
        const averageScore = Math.round(avgScoreResult[0]?.average || 0); 
        
        const pendingQuestions = 0; 
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        // (Backend ตอบกลับ)
        res.status(200).json({
            userCount,
            interviewCount,
            usageRate,
            pendingQuestions,
            // ⭐️ [ส่งค่าที่ถูกต้อง] ⭐️
            questionCount,
            averageScore 
        });

    } catch (error) {
        console.error("Error in getDashboardStats:", error); 
        res.status(500).json({ message: "Server error fetching stats", error: error.message });
    }
};

// --- 2. สำหรับกราฟเส้น (ฉบับแก้ไขสำหรับ Recharts) ---
exports.getLineChartData = async (req, res) => {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0); // 👈 เริ่มนับจากเที่ยงคืน

        // 1. ดึงข้อมูลการสัมภาษณ์
        const interviewData = await InterviewSession.findAll({
            attributes: [
                [sequelize.fn('DATE_TRUNC', 'day', sequelize.col('createdAt')), 'rawDate'], 
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            where: { createdAt: { [Op.gte]: sevenDaysAgo } }, // 👈 ใช้ gte (>=)
            group: ['rawDate'],
            order: [['rawDate', 'ASC']]
        });

        // 2. สร้าง Map ข้อมูลดิบที่ได้ (เพื่อค้นหาได้เร็ว)
        const dataMap = new Map();
        interviewData.forEach(item => {
            const dateKey = new Date(item.get('rawDate')).toISOString().split('T')[0];
            dataMap.set(dateKey, parseInt(item.get('count'), 10));
        });

        // 3. สร้าง Array 7 วันย้อนหลัง (เพื่อให้กราฟแสดงครบ 7 วัน แม้วันนั้นจะไม่มีข้อมูล)
        const rechartsData = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            
            const key = d.toISOString().split('T')[0]; // 'YYYY-MM-DD'
            const label = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }); 

            rechartsData.push({
                day: label, // 🎯 'day' ต้องตรงกับ dataKey ของ <XAxis>
                count: dataMap.get(key) || 0 // 🎯 'count' ต้องตรงกับ dataKey ของ <Line>
            });
        }
res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        // 4. (Backend ตอบกลับ) ส่ง Array กลับไป
        res.status(200).json(rechartsData);

    } catch (error) {
        console.error("Error in getLineChartData:", error);
        res.status(500).json({ message: "Server error fetching line chart data", error: error.message });
    }
};

// --- 3. สำหรับกราฟวงกลม (ฉบับแก้ไข) ---
exports.getPieChartData = async (req, res) => {
    try {
        // เริ่ม Query จากตาราง Category
        const data = await Category.findAll({
            attributes: [
                'name', // 1. เอาชื่อ Category
                // 2. นับจำนวน InterviewSession ที่อยู่ข้างใน
                [sequelize.fn('COUNT', sequelize.col('jobPositions.interviewSessions.id')), 'value'] 
            ],
            include: [{
                model: JobPosition,
                as: 'jobPositions', // (จาก models/category.js)
                attributes: [], // ไม่ต้องเอาข้อมูล JobPosition
                required: true, // INNER JOIN
                include: [{
                    model: InterviewSession,
                    as: 'interviewSessions', // (จาก models/jobposition.js)
                    attributes: [], // ไม่ต้องเอาข้อมูล Session
                    required: true // INNER JOIN
                }]
            }],
            group: ['Category.id', 'Category.name'], // จัดกลุ่มตาม Category
            order: [[sequelize.fn('COUNT', sequelize.col('jobPositions.interviewSessions.id')), 'DESC']]
        });

        // จัด Format ข้อมูล ( [ { name: 'Frontend', value: 10 }, ... ] )
        const pieChartData = data.map(item => ({
            name: item.name, // 'name' สำหรับ <Legend>
            value: parseInt(item.get('value'), 10) // 'value' สำหรับ <Pie>
        }));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        // (Backend ตอบกลับ)
        res.status(200).json(pieChartData);

    } catch (error) {
        console.error("Error in getPieChartData:", error);
        res.status(500).json({ message: "Server error fetching pie chart data", error: error.message });
    }
};

// --- 4. สำหรับตารางบทสัมภาษณ์ล่าสุด (ฉบับแก้ไข) ---
exports.getRecentInterviews = async (req, res) => {
    try {
        const recentSessions = await InterviewSession.findAll({
            where: {
                status: 'COMPLETED' // กรองเอาเฉพาะ Session ที่เสร็จแล้ว
            },
            limit: 5, 
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'user', // (จาก models/interviewsession.js)
                    attributes: ['firstName', 'lastName']
                }
                // (เราไม่ Join JobPosition เพราะใช้ jobTitle จาก Session)
            ],
            //where: {
               // overallStatus: { [Op.ne]: null } // เอาเฉพาะที่สัมภาษณ์จบแล้ว
            
        });

        // จัด Format ข้อมูล
        const formattedData = recentSessions.map(session => ({
            id: session.id,
            user: `${session.user?.firstName || ''} ${session.user?.lastName || 'N/A'}`,
            position: session.jobTitle || 'N/A', // 👈 ใช้ jobTitle จาก Session โดยตรง
            score: session.overallScore || 0,
            date: new Date(session.createdAt).toLocaleDateString('th-TH', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            })
        }));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        // (Backend ตอบกลับ)
        res.status(200).json(formattedData);

    } catch (error) {
        console.error("Error in getRecentInterviews:", error); 
        res.status(500).json({ message: "Server error fetching recent interviews", error: error.message });
    }
};

// --- 5. สำหรับตารางคำถามยอดนิยม (ฉบับแก้ไข) ---
exports.getTopQuestions = async (req, res) => {
    try {
        const topQuestionsData = await Answer.findAll({ // 👈 ใช้ Model 'Answer'
            attributes: [
                'questionId',
                [sequelize.fn('COUNT', sequelize.col('questionId')), 'used']
            ],
            include: [{
                model: Question, // (จาก models/answer.js)
                as: 'Question',
                attributes: ['content'] // 👈 (จาก models/question.js)
            }],
            group: ['questionId', 'Question.id', 'Question.content'], // 👈 อ้างอิง Model
            order: [[sequelize.fn('COUNT', sequelize.col('questionId')), 'DESC']],
            limit: 5
        });

        // จัด Format ข้อมูล
        const formattedData = topQuestionsData.map(item => ({
            id: item.questionId,
            question: item.Question?.content || 'Question not found', // 👈 อ้างอิง Model
            used: parseInt(item.get('used'), 10)
        }));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        // (Backend ตอบกลับ)
        res.status(200).json(formattedData);

    } catch (error) {
        console.error("Error in getTopQuestions:", error);
        res.status(500).json({ message: "Server error fetching top questions", error: error.message });
    }
};