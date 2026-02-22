// controllers/careerInfoController.js

const {
    JobPosition,
    Category,
    Question,
    InterviewSession,
    User,
    sequelize
} = require('../models');
const { Op, fn, col, literal } = require('sequelize');

// 💡 ฟังก์ชันช่วยเหลือ: คำนวณคะแนนเฉลี่ยรวมจาก Session ที่จบแล้ว
const calculateAvgScore = async (positionId) => {
    const result = await InterviewSession.findAll({
        attributes: [
            [fn('AVG', col('overallScore')), 'average']
        ],
        where: {
            positionId: positionId,
            // ใช้เฉพาะสถานะที่ถูกต้อง (ตรวจสอบให้แน่ใจว่าระบบมีการอัปเดตสถานะนี้)
            overallStatus: { [Op.in]: ['PASS', 'FAIL'] }
        },
        raw: true
    });
    // ใช้ Math.round() เพื่อปัดเศษคะแนนเฉลี่ย
    return result[0]?.average ? Math.round(result[0].average) : 0;
};

const calculatePerformanceTrend = async (positionId, weeks = 4) => {
    const period = weeks * 7;
    
    // ⭐️ 1. สร้างวันอ้างอิงเป็น UTC
    const todayUTC = new Date(Date.UTC(
        new Date().getUTCFullYear(),
        new Date().getUTCMonth(),
        new Date().getUTCDate()
    )); // นี่คือวันที่ปัจจุบัน เวลา 00:00:00 UTC
    
    const daysAgo = new Date(todayUTC.getTime());
    daysAgo.setUTCDate(todayUTC.getUTCDate() - period); // ⭐️ 2. ใช้ setUTCDate

    // 1. ดึงข้อมูลคะแนนเฉลี่ยตามสัปดาห์
    const trendDataRaw = await InterviewSession.findAll({
        attributes: [
            [fn('DATE_TRUNC', 'week', col('createdAt')), 'weekStart'], 
            [fn('AVG', col('overallScore')), 'averageScore']
        ],
        where: {
            positionId: positionId,
            overallStatus: { [Op.in]: ['PASS', 'FAIL'] }, 
            createdAt: { [Op.gte]: daysAgo }
        },
        group: ['weekStart'],
        order: [[literal('"weekStart"'), 'ASC']],
        raw: true
    });

    // 2. จัด Format ให้ครบทุกสัปดาห์
    const trendMap = new Map();
    trendDataRaw.forEach(item => {
        // item.weekStart เป็น UTC อยู่แล้ว ("2025-10-20T00:00:00.000Z")
        const weekKey = new Date(item.weekStart).toISOString().split('T')[0];
        trendMap.set(weekKey, Math.round(item.averageScore));
    });

    const performanceTrend = [];
    // สร้างข้อมูลสำหรับ 'weeks' สัปดาห์ย้อนหลัง
    for (let i = weeks - 1; i >= 0; i--) {
        const d = new Date(todayUTC.getTime()); // ⭐️ 3. เริ่มต้นด้วย UTC

        // หาวันจันทร์ของสัปดาห์ (ใช้ getUTCDay)
        const dayOfWeek = d.getUTCDay(); // ⭐️ 4. ใช้ getUTCDay (0=Sun, 1=Mon)
        const daysToSubtract = (dayOfWeek === 0) ? 6 : (dayOfWeek - 1); 
        
        d.setUTCDate(d.getUTCDate() - daysToSubtract - (i * 7)); // ⭐️ 5. ใช้ setUTCDate
        const weekStartKey = d.toISOString().split('T')[0]; // Key นี้จะตรงกับ Map แล้ว

        // สร้าง Label สำหรับสัปดาห์
        const endDate = new Date(d.getTime());
        endDate.setUTCDate(d.getUTCDate() + 6); // ⭐️ 6. ใช้ setUTCDate
        
        // ⭐️ 7. ใช้ getUTCDate และ getUTCMonth สำหรับ Label
        const label = `${d.getUTCDate()}/${d.getUTCMonth()+1} - ${endDate.getUTCDate()}/${endDate.getUTCMonth()+1}`;

        performanceTrend.push({
            week: label,
            avg: trendMap.get(weekStartKey) || 0 // ⭐️ 8. ดึงข้อมูลได้สำเร็จ
        });
    }

    return performanceTrend;
};

/**
 * [Career Info] GET /api/admin/career/categories
 * ดึงรายการ Category และ Positions เพื่อแสดงในแถบด้านซ้าย
 */
exports.getCategoriesWithPositions = async (req, res) => {
    try {
        const categories = await Category.findAll({
            attributes: ['id', 'name'],
            order: [['name', 'ASC']],
            include: [{
                model: JobPosition,
                as: 'jobPositions', // Alias ของ JobPosition คือ 'jobPositions'
                attributes: [
                    'id',
                    'title',
                    // ✅ [แก้ไขแล้ว] อ้างอิง 'Questions.id' (ตัวใหญ่) ให้ตรงกับ 'as'
                    [sequelize.fn('COUNT', sequelize.col('jobPositions.Questions.id')), 'questionCount']
                ],
                include: [{
                    model: Question,
                    as: 'Questions', // Alias ของ Question คือ 'Questions'
                    attributes: [], // ไม่ต้องดึง attributes ของ Question มาก็ได้ แค่ใช้ join เพื่อนับ
                    required: false // ใช้ LEFT JOIN เพื่อให้ JobPosition ที่ไม่มี Question ยังแสดงอยู่
                }],
                // ✅ [แก้ไขแล้ว] ลบ group ซ้อนด้านในออก
            }],
            // ✅ group ด้านนอกนี้ถูกต้องแล้ว
            group: [
                'Category.id',          // ต้อง group ตาม Primary Key ของ Category
                'Category.name',
                'jobPositions.id',      // ต้อง group ตาม Primary Key ของ JobPosition ที่ include มาด้วย
                'jobPositions.title'
                // ไม่ต้อง group ตาม 'jobPositions.Questions.id' เพราะเรา COUNT มัน
            ]
        });

        // Debug Log (เอาออกเมื่อใช้งานจริง)
        console.log("--- DEBUG: Raw Categories Data ---");
        console.log(JSON.stringify(categories, null, 2));

        const formattedCategories = categories.map(cat => ({
            id: cat.id,
            name: cat.name,
           jobPositions: (cat.jobPositions || []).map(pos => ({ // เพิ่ม || [] เพื่อป้องกัน Error ถ้า jobPositions เป็น null
                id: pos.id,
                title: pos.title,
                // ใช้ .get() เพื่อเข้าถึงค่า COUNT ที่คำนวณมา
                questionCount: parseInt(pos.get('questionCount'), 10) || 0
            }))
        }));

        res.status(200).json(formattedCategories);

    } catch (error) {
        console.error("Error fetching categories and positions for career info:", error.stack); // แสดง Stack Trace
        res.status(500).json({ message: "Failed to fetch career list.", error: error.message });
    }
};

/**
 * [Career Info] GET /api/admin/career/position/:id
 * ดึงข้อมูลรายละเอียด Chart และ Summary ของตำแหน่งงานที่ถูกเลือก
 */
exports.getPositionDetails = async (req, res) => {
    try {
        const positionId = req.params.id;

        const position = await JobPosition.findByPk(positionId, {
            include: [
                // ✅ ตรวจสอบว่า as: 'category' ตรงกับ JobPosition.js
                { model: Category, as: 'category', attributes: ['name'] },
                // ✅ ตรวจสอบว่า as: 'Creator' ตรงกับ JobPosition.js
                { model: User, as: 'Creator', attributes: ['firstName', 'lastName'] }
            ]
        });

        if (!position) {
            return res.status(404).json({ message: "Position not found." });
        }

        // 1. คำนวณ Question Count
        const questionCount = await Question.count({ where: { positionId: positionId } });

        // 2. คำนวณ Average Score (ใช้ฟังก์ชัน helper)
        const avgScore = await calculateAvgScore(positionId);

        // 3. คำนวณ Chart Data (Trend)
        const performanceTrend = await calculatePerformanceTrend(positionId, 4); // ดึงข้อมูล 4 สัปดาห์
console.log(`[DEBUG] Final Data for Position ID: ${positionId}`);
    console.log("[DEBUG] AvgScore Calculated:", avgScore);
    console.log("[DEBUG] Trend Data Sent to Frontend:", JSON.stringify(performanceTrend, null, 2));
        // 4. จัดการ Skills Data
        // ⚠️ [ตรวจสอบ!] ถ้า skills ใน Model เป็น JSON/JSONB ให้ลบ JSON.parse() ออก
        let skillsData = [];
        try {
            // ถ้า skills เป็น String JSON
            if (typeof position.skills === 'string') {
                 skillsData = JSON.parse(position.skills || '[]');
            }
            // ถ้า skills เป็น Object/Array อยู่แล้ว (จาก DataTypes.JSON/JSONB)
            else if (position.skills) {
                 skillsData = position.skills;
            }
        } catch (parseError) {
             console.error("Error parsing skills JSON:", parseError);
             // ใช้ Array ว่างถ้า Parse ไม่ได้
        }

        // 5. จัด Format ข้อมูล Response
        const details = {
            id: position.id,
            title: position.title,
            // ✅ [แก้ไขแล้ว] ใช้ position.category (ตัวเล็ก) ให้ตรงกับ 'as'
            categoryName: position.category?.name || 'N/A',
            creatorName: `${position.Creator?.firstName || ''} ${position.Creator?.lastName || ''}`.trim() || 'N/A',
            description: position.description || '', // เพิ่ม || ''
            skills: skillsData,
            // เพิ่ม || [] เพื่อป้องกัน Error ถ้าเป็น null/undefined
            recommended: position.recommendedSkills || [],
            careerPath: position.careerPath || [],
            salaryRange: position.salaryRange || 'N/A',

            questionCount: questionCount,
            avgScore: avgScore,
            lastUpdated: position.updatedAt,

            // Chart Data
            chartData: {
                // ตรวจสอบว่า skillsData เป็น Array และมี property ที่ถูกต้อง
                skillBar: Array.isArray(skillsData) ? skillsData.map(s => ({ name: s?.name || 'Unknown', level: s?.level || 0 })) : [],
                trend: performanceTrend,
            }
        };

        res.status(200).json(details);

    } catch (error) {
        console.error("Error fetching position details:", error.stack); // แสดง Stack Trace
        res.status(500).json({ message: "Failed to fetch position details.", error: error.message });
    }
};

/**
 * [Career Info] GET /api/admin/career/export-pdf/:id
 * Placeholder สำหรับการสร้าง PDF Report
 */
exports.exportPositionPDF = async (req, res) => {
    try {
        // TODO: Implement PDF generation logic here
        res.status(501).json({ message: "PDF generation not implemented yet." });
    } catch (error) {
        console.error("Error exporting PDF:", error.stack); // แสดง Stack Trace
        res.status(500).json({ message: "Failed to generate PDF.", error: error.message });
    }
};
