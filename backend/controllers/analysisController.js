// controllers/analysisController.js

const { v4: uuidv4 } = require('uuid');
// 🎯 Import Models และ Sequelize ที่จำเป็นทั้งหมด
const { User, Question, JobPosition, Category, Answer, InterviewSession, sequelize } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const { generateFeedbackAndNextQuestion, generateSingleAnalysis } = require('../services/geminiService'); 
const { Parser } = require('json2csv'); // 💡 Import นี้สำหรับ CSV

// ==========================================================
// 0. HELPER FUNCTIONS (สำหรับ Admin Routes)
// ==========================================================

/**
 * 💡 (Helper 1) คำนวณคะแนน 0-100% สำหรับ Single Answer
 * (เลียนแบบตรรกะจาก InterviewController)
 */
const calculateSingleScore = (analysisResult) => {
    const subScores = analysisResult?.subScores;
    if (!Array.isArray(subScores) || subScores.length === 0) return 0;
    
    let totalScore = 0;
    let totalCriteria = 0; // คะแนนเต็ม (เช่น 5)
    subScores.forEach(scoreItem => {
        totalScore += (scoreItem.score || 0);
        totalCriteria += 5; // 💡 สมมติว่าคะแนนเต็มของแต่ละเกณฑ์คือ 5 (เหมือนใน InterviewController)
    });
    
    if (totalCriteria === 0) return 0;
    return Math.round((totalScore / totalCriteria) * 100);
};

/**
 * 💡 (Helper 2) Format ข้อมูล Group (จาก InterviewSession)
 */
const formatGroupRecord = (session) => {
    if (!session || !session.position) return null; // ถ้า Join ไม่เจอ position ให้ข้าม

    // ⭐️ [FIX] เพิ่มตรรกะจัดการ skills ที่เป็น JSON Array ⭐️
    let skillsList = [];
    const skillsData = session.position?.skills; // ดึงข้อมูล skills

    if (Array.isArray(skillsData)) {
        // 1. รูปแบบใหม่: [{name: "React", level: 5}, ...]
        skillsList = skillsData.map(skill => skill.name); 
    } else if (typeof skillsData === 'string' && skillsData.length > 0) {
        // 2. รูปแบบเก่า (เผื่อไว้): "React,JS"
        skillsList = skillsData.split(',').map(s => s.trim());
    }
    // ถ้า skillsData เป็น null, skillsList จะเป็น [] (Array ว่าง)
    // ⭐️ [FIX] สิ้นสุด ⭐️

    return {
        id: session.id,
        type: "group",
        groupName: session.jobTitle,
        user: session.user ? `${session.user.firstName} ${session.user.lastName}` : 'N/A',
        userName: session.user ? `${session.user.firstName} ${session.user.lastName}` : 'N/A',
        position: session.position?.title || 'N/A',
        positionName: session.position?.title || 'N/A',
        date: session.createdAt,
        total: session.overallScore || 0,
        skills: skillsList, // 👈 [FIX] ใช้ตัวแปรที่แปลงแล้ว
    };
};

/**
 * 💡 (Helper 3) Format ข้อมูล Single (จาก Answer)
 */
const formatSingleRecord = (answer) => {
    // ❗️ [แก้ไข] เพิ่มการตรวจสอบ JobPosition ด้วย
    if (!answer.Question || !answer.User || !answer.Question.JobPosition) return null; 

    const q = answer.Question;
    const u = answer.User; 
    
    // ⭐️ [เพิ่ม] ตรรกะดึง Skills (คัดลอกจาก formatGroupRecord) ⭐️
    let skillsList = [];
    // ❗️ [แก้ไข] เปลี่ยนจาก 'session.position' เป็น 'q.JobPosition'
    const skillsData = q.JobPosition?.skills; // ดึงข้อมูล skills จาก JobPosition ที่ผูกกับ Question

    if (Array.isArray(skillsData)) {
        // 1. รูปแบบใหม่: [{name: "React", level: 5}, ...]
        skillsList = skillsData.map(skill => skill.name); 
    } else if (typeof skillsData === 'string' && skillsData.length > 0) {
        // 2. รูปแบบเก่า (เผื่อไว้): "React,JS"
        skillsList = skillsData.split(',').map(s => s.trim());
    }
    // ⭐️ [สิ้นสุดการเพิ่ม] ⭐️
    
    // ดึงชื่อตำแหน่งและสายงาน
    const positionTitle = q.JobPosition?.title || 'N/A';
    const categoryName = q.JobPosition?.category?.name || 'N/A';

    return {
        id: answer.id,
        analysisId: answer.analysisId,
        type: 'single',
        user: u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : 'N/A',
        userName: u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : 'N/A', 
        position: positionTitle,
        positionName: positionTitle, 
        question: q.content,
        total: answer.overallScore, 
        date: answer.createdAt,
        skills: skillsList, // ✅✅ [เพิ่ม] ส่ง skills กลับไปในผลลัพธ์
    };
};

/**
 * 💡 (Helper 4) ตรวจสอบ ID ว่าเป็น UUID (สำหรับ Group) หรือไม่
 */
const isUUID = (id) => {
    // Regex นี้อาจไม่สมบูรณ์ 100% แต่เพียงพอสำหรับแยก int (Answer) กับ UUID (Session)
    return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id);
};

// ==========================================================
// 1. USER-FACING Routes (Polling & Single Question Analysis)
// ==========================================================

/**
 * GET /api/analysis/status/:sessionId - ตรวจสอบสถานะของ Session (User Polling)
 */
const checkSessionStatus = async (req, res) => {
    try {
        const { sessionId } = req.params;

        const session = await InterviewSession.findByPk(sessionId, {
            attributes: ['status', 'id'] // ❗️ เปลี่ยนจาก overallStatus เป็น status
        });

        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }

        // 1. ถ้ายังประมวลผลไม่เสร็จ (IN_PROGRESS)
        if (session.status === 'IN_PROGRESS' || session.status === 'ANALYZING') {
            return res.status(202).json({ 
                status: 'processing', // 👈 ส่ง 202 (Accepted)
                message: "Analysis is still in progress." 
            });
        }

        // 2. ถ้าประมวลผลเสร็จแล้ว (COMPLETED) หรือ ERROR
        return res.status(200).json({ 
            status: session.status === 'COMPLETED' ? 'completed' : 'error', // 👈 ส่ง 200 (OK)
            sessionId: session.id
        });

    } catch (error) {
        console.error("Error checking analysis status:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

/**
 * POST /api/analysis/single-question/:questionId - ส่งคำตอบคำถามเดี่ยวเพื่อวิเคราะห์
 */
const submitSingleQuestionAnswer = async (req, res) => {
    const userId = req.user.id; 
    const { questionId } = req.params;
    const { answer } = req.body;
    
    if (!answer || !answer.trim()) {
        return res.status(400).json({ message: 'Answer content is required.' });
    }
    try {
        const question = await Question.findByPk(questionId);
        if (!question) {
            return res.status(404).json({ message: 'Question not found.' });
        }
        const questionText = question.content; 
        
        // 🚀 เรียกใช้ Gemini Service
        const analysisResult = await generateSingleAnalysis(
            questionText, 
            answer, 
            question.type
        );
        const newAnalysisId = uuidv4();
        
        // ⭐️ 1. คำนวณคะแนน (0-100%)
        const score = calculateSingleScore(analysisResult); 
        
        // ❗️ สร้าง Answer Record
        await Answer.create({
            userId,
            questionId: question.id,
            analysisId: newAnalysisId, 
            answerText: answer,
            analysisResult: analysisResult,
            overallScore: score, // ⭐️ 2. บันทึกคะแนนลง DB
            sessionId: null,
        });
        
        res.status(200).json({ 
            message: 'Single question analysis submitted and analysis started.',
            analysisId: newAnalysisId,
        });
    } catch (error) {
        console.error(`Error submitting single question answer for QID ${questionId}:`, error);
        res.status(500).json({ message: "Failed to submit and analyze single answer." });
    }
};

/**
 * GET /api/analysis/summary/:analysisId - ดึงผลสรุปการวิเคราะห์คำถามเดี่ยว
 */
const getSingleQuestionAnalysisSummary = async (req, res) => {
    try {
        const { analysisId } = req.params;
        const userId = req.user.id;
        
        const answerResult = await Answer.findOne({ 
            where: { analysisId: analysisId, userId: userId }, 
            include: [
                { 
                    model: Question, 
                    as: 'Question', 
                    attributes: ['content', 'type'], // 1. (ถูกต้อง) ไม่มี 'role'
                    
                    // ⭐️ [แก้ไข] เพิ่ม include ซ้อนตรงนี้
                    include: [
                        {
                            model: JobPosition, 
                            as: 'JobPosition',
                            attributes: ['title']
                        }
                    ]
                }
            ] 
        });

        if (!answerResult) {
            return res.status(404).json({ message: 'Analysis summary not found or access denied.' });
        }
        
        const question = answerResult.Question;
        const analysisData = answerResult.analysisResult || {}; 

        // ⭐️ [แก้ไข] ดึง title ออกมาจาก JobPosition ที่ซ้อนอยู่
        const roleTitle = (question.JobPosition && question.JobPosition.title) 
                            ? question.JobPosition.title 
                            : 'ไม่ระบุตำแหน่ง';
        
        // 💡 จัด format ให้ Frontend
        const singleQuestionAnalysis = {
            questionText: question.content,
            userAnswer: answerResult.answerText,
            type: question.type,
            roleTitle: roleTitle, // ⭐️ [แก้ไข] ส่ง roleTitle กลับไปด้วย
            subScores: analysisData.subScores || [],
            strengths: analysisData.strengths || [],
            improvements: analysisData.improvements || [],
            aiRecommendation: analysisData.aiRecommendation || 'ไม่มีคำแนะนำจาก AI.',
            suggestedAnswer: analysisData.suggestedAnswer || 'ไม่มีคำตอบแนะนำ.',
        };
        
        res.status(200).json({ 
            summary: {
                questionAnalysis: [singleQuestionAnalysis]
            },
            status: 'COMPLETED'
        });
    } catch (error) {
    // ⭐️ Log ข้อผิดพลาดจริงไว้ดูใน Server
    console.error("FATAL ERROR in getSingleQuestionAnalysisSummary:", error.message, error.stack); 
    
    // ⭐️ ส่งข้อความทั่วไปกลับไปหา Client
    res.status(500).json({ 
        message: "Internal Server Error: Failed to retrieve analysis data."
    });
}
};

// ==========================================================
// 2. ADMIN Routes (Answer Analysis Management)
// ==========================================================

/**
 * [Admin] GET /api/admin/analysis/summary - ดึงข้อมูลสรุปและ Charts
 */
exports.getAnalysisSummary = async (req, res) => {
    try {
        // 1. Fetch all data (unpaginated)
        // 🎯 FIX 1: เพิ่มเงื่อนไข WHERE สำหรับ Search
        const { search = '' } = req.query;
        const userSearchWhere = search ? {
             [Op.or]: [
                { firstName: { [Op.iLike]: `%${search}%` } },
                { lastName: { [Op.iLike]: `%${search}%` } }
            ]
        } : {};
        
        const groups = await InterviewSession.findAll({
            where: { status: 'COMPLETED' },
            attributes: ['id', 'jobTitle', 'createdAt', 'overallScore'],
            include: [
                { model: User, as: 'user', attributes: ['firstName', 'lastName'], where: userSearchWhere, required: !!search },
                { model: JobPosition, as: 'position', attributes: ['title', 'skills'] }
            ]
        });

        const singles = await Answer.findAll({
            where: { 
                sessionId: null, 
                analysisResult: { [Op.ne]: null },
            },
            attributes: ['id', 'createdAt', 'analysisResult', 'overallScore'], 
            include: [
                // ⭐️ FIX 2: ใช้ as: 'User' (U ใหญ่)
                { 
                    model: User, 
                    as: 'User', 
                    attributes: ['firstName', 'lastName'],
                    where: userSearchWhere,
                    required: !!search
                },
                { 
                   model: Question, 
                    as: 'Question', 
                    attributes: ['content'], // หรือ attributes อื่นๆ ที่จำเป็น
                    // ⭐️⭐️ เพิ่ม include JobPosition ตรงนี้ ⭐️⭐️
                    include: [{
                        model: JobPosition,
                        as: 'JobPosition', // ต้องตรงกับ alias ใน Model
                        attributes: ['title'] // ดึง title มาใช้
                    }]
                }
            ]
        });
        // 2. Format and Merge (ใช้ .filter(Boolean) เพื่อลบรายการที่ Join ไม่สำเร็จ)
        const formattedGroups = groups.map(formatGroupRecord).filter(Boolean);
        const formattedSingles = singles.map(formatSingleRecord).filter(Boolean);
        const allRecords = [...formattedGroups, ...formattedSingles];

        if (allRecords.length === 0) {
            // ... (Return empty stats) ...
            return res.status(200).json({ 
                total: 0, avgScore: 0, topScore: 0, pending: 0, 
                avgByPosition: [], trendData: [], skillDist: [], 
                availablePositions: [] 
            });
        }

        // 3. Calculate Stats
        const total = allRecords.length;
        const totalScoreSum = allRecords.reduce((s, r) => s + (r.total || 0), 0);
        const avgScore = Math.round(totalScoreSum / total);
        const topScore = Math.max(...allRecords.map(r => r.total || 0));
        
        const pendingCount = await InterviewSession.count({ 
            where: { status: { [Op.in]: ['IN_PROGRESS', 'ANALYZING'] } } 
        });

        // 4. Calculate Charts (Logic เดิมใช้ได้)
        const posMap = {};
        allRecords.forEach(r => {
            const pos = r.positionName;
            if (!posMap[pos]) posMap[pos] = { sum: 0, count: 0 };
            posMap[pos].sum += (r.total || 0);
            posMap[pos].count += 1;
        });
        const avgByPosition = Object.entries(posMap).map(([pos, data]) => ({
            position: pos,
            avg: Math.round(data.sum / data.count)
        }));

        const trendMap = {};
        allRecords.forEach(r => {
            const date = new Date(r.date).toISOString().split('T')[0];
            trendMap[date] = (trendMap[date] || 0) + 1;
        });
        const trendData = Object.entries(trendMap)
            .sort((a, b) => new Date(a[0]) - new Date(b[0]))
            .map(([date, count]) => ({ date, count }));

        const skillMap = {};
        allRecords.forEach(r => {
            (r.skills || []).forEach(skill => {
                if (skill) {
                   skillMap[skill] = (skillMap[skill] || 0) + 1;
                }
            });
        });
        const skillDist = Object.entries(skillMap).map(([name, value]) => ({ name, value }));
        
        const allPositions = await JobPosition.findAll({ attributes: ['title'] });
        const availablePositions = allPositions.map(p => p.title);

        res.status(200).json({ 
            total, avgScore, topScore, pending: pendingCount,
            avgByPosition, trendData, skillDist, 
            availablePositions 
        });

    } catch (error) {
        console.error("Error in getAnalysisSummary:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] GET /api/admin/analysis - ดึงข้อมูลสำหรับตารางหลัก (ตารางคำตอบ)
 */
exports.getAnalysisRecords = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 6,
            sortBy = 'date_desc',
            questionType = 'all',
            positionFilter = 'All',
            minScore = 0,
            search = ''
        } = req.query;

        const limit = parseInt(pageSize, 10);
        const offset = (page - 1) * limit;
        const minScoreValue = parseFloat(minScore);
        
        // --- 1. Define Filters (เหมือนเดิม) ---
        const scoreWhere = { overallScore: { [Op.gte]: minScoreValue } };
        const userSearchWhere = search ? {
             [Op.or]: [
                 { firstName: { [Op.iLike]: `%${search}%` } },
                 { lastName: { [Op.iLike]: `%${search}%` } }
             ]
        } : {};
        const posWhere = positionFilter !== 'All' ? { title: positionFilter } : {};
        
        const orderOptions = [];
        switch (sortBy) {
            case "date_asc": orderOptions.push(['createdAt', 'ASC']); break;
            case "score_asc": orderOptions.push(['overallScore', 'ASC']); break;
            case "score_desc": orderOptions.push(['overallScore', 'DESC']); break;
            case "date_desc": default: orderOptions.push(['createdAt', 'DESC']); break;
        }

        // --- 2. Define Query Options ---
        const baseQueryOptions = {
            order: orderOptions,
            subQuery: true 
        };

        const dbPaginationOptions = {
            ...baseQueryOptions,
            limit: limit,
            offset: offset,
        };
        
        let allRecords = [];
        let totalCount = 0;

        // --- 3. Fetch Data ---

        // ⭐️ CASE 1: Fetch ONLY Group (Database handles pagination)
        if (questionType === 'group') {
            
            const sessionWhere = { status: 'COMPLETED', ...scoreWhere };
            const isPositionFiltered = (positionFilter !== 'All');

            // 1. [เพิ่ม] Include สำหรับการ "นับ" (COUNT)
            const filterInclude = [
                { 
                    model: User, as: 'user', 
                    where: userSearchWhere, 
                    required: !!search, 
                    attributes: [] 
                },
                { 
                    model: JobPosition, as: 'position', 
                    where: posWhere, 
                    required: isPositionFiltered,
                    attributes: [],
                    include: [{ model: Category, as: 'category', attributes: [] }]
                }
            ];

            // 2. [เพิ่ม] Include สำหรับการ "ดึงข้อมูล" (Data)
            const dataInclude = [
                { 
                    model: User, as: 'user', 
                    attributes: ['firstName', 'lastName'], 
                    where: userSearchWhere, 
                    required: !!search 
                },
                { 
                    model: JobPosition, as: 'position', 
                    where: posWhere, 
                    required: isPositionFiltered,
                    attributes: ['title', 'skills'],
                    include: [{ model: Category, as: 'category', attributes: ['name'] }]
                }
            ];

            // 3. [เปลี่ยน] รัน 2 คำสั่งพร้อมกัน
            const [countResult, rowsResult] = await Promise.all([
                // Query A: นับจำนวน (ใช้ findAll + attributes:['id'])
                InterviewSession.findAll({
                    where: sessionWhere,
                    include: filterInclude,
                    attributes: ['id'], // 👈 [สำคัญ] ดึงมาแค่ ID
                    distinct: true
                }),

                // Query B: ดึงข้อมูล (ใช้ dataInclude)
                InterviewSession.findAll({
                    where: sessionWhere,
                    attributes: ['id', 'jobTitle', 'createdAt', 'overallScore'],
                    include: dataInclude,
                    ...dbPaginationOptions // ใส่ limit, offset, order ที่นี่
                })
            ]);
            
            // 4. [เปลี่ยน] นำผลลัพธ์มาใช้
            allRecords = rowsResult.map(formatGroupRecord).filter(Boolean);
            totalCount = countResult.length; // 👈 [สำคัญ] เปลี่ยนมาใช้ .length
        }
        else if (questionType === 'single') {
            
            const answerWhere = { sessionId: null, analysisResult: { [Op.ne]: null }, ...scoreWhere };
            const isPositionFiltered = (positionFilter !== 'All');
            
            // 1. Include สำหรับการ "กรอง" (Filter)
            // (เหมือนเดิม)
            const filterInclude = [
                { 
                    model: User, as: 'User', 
                    where: userSearchWhere, 
                    required: !!search,
                    attributes: [] 
                },
                { 
                    model: Question, as: 'Question', 
                    attributes: [], 
                    required: isPositionFiltered,
                    include: [{
                        model: JobPosition, as: 'JobPosition', 
                        where: posWhere, 
                        required: isPositionFiltered,
                        attributes: [] 
                    }]
                }
            ];

            // 2. Include สำหรับการ "ดึงข้อมูล" (Data)
            // (เหมือนเดิม)
            const dataInclude = [
                { 
                    model: User, as: 'User', 
                    attributes: ['firstName', 'lastName'],
                    where: userSearchWhere, 
                    required: !!search 
                },
                { 
                    model: Question, as: 'Question', 
                    attributes: ['content'],
                    required: isPositionFiltered,
                    include: [{
                        model: JobPosition, as: 'JobPosition', 
                        attributes: ['title', 'skills'],
                        where: posWhere, 
                        required: isPositionFiltered,
                        include: [{ model: Category, as: 'category', attributes: ['name'] }]
                    }]
                }
            ];

            // 3. รัน 2 คำสั่งพร้อมกัน
            const [countResult, rowsResult] = await Promise.all([

                // ⭐️ Query A: [เปลี่ยน] ใช้วิธี findAll + attributes:['id'] แทน .count()
                Answer.findAll({
                    where: answerWhere,
                    include: filterInclude,
                    attributes: ['id'], // 👈 [สำคัญ] ดึงมาแค่ ID
                    distinct: true
                }),

                // Query B: ดึงข้อมูล (ใช้ dataInclude)
                Answer.findAll({
                    where: answerWhere,
                    include: dataInclude,
                    ...dbPaginationOptions // ใส่ limit, offset, order ที่นี่
                })
            ]);
            
            // 4. นำผลลัพธ์มาใช้
            allRecords = rowsResult.map(formatSingleRecord).filter(Boolean);
            totalCount = countResult.length; // 👈 [สำคัญ] เปลี่ยนมาใช้ .length
        }
        
        // ⭐️ CASE 3: Fetch ALL (JS handles pagination)
        else { // questionType === 'all'
            // (ลบ qSearchWhere ออก)

            const groups = await InterviewSession.findAll({
                where: { status: 'COMPLETED', ...scoreWhere },
                attributes: ['id', 'jobTitle', 'createdAt', 'overallScore'],
                include: [
                    { model: User, as: 'user', attributes: ['firstName', 'lastName'], where: userSearchWhere, required: !!search },
                    { 
                        model: JobPosition, as: 'position', where: posWhere, required: (positionFilter !== 'All'),
                        attributes: ['title', 'skills'],
                        include: [{ model: Category, as: 'category', attributes: ['name'] }]
                    }
                ],
                ...baseQueryOptions 
            });

            const singles = await Answer.findAll({
                where: { sessionId: null, analysisResult: { [Op.ne]: null }, ...scoreWhere },
                attributes: ['id', 'analysisId', 'createdAt', 'overallScore'],
                include: [
                    { model: User, as: 'User', attributes: ['firstName', 'lastName'], where: userSearchWhere, required: !!search },
                    { 
                        model: Question, as: 'Question', 
                        // 💡 [จุดแก้ไข] ลบ where และ required ออกจากตรงนี้
                        attributes: ['content'],
                        include: [{
                            model: JobPosition, as: 'JobPosition', attributes: ['title', 'skills'], where: posWhere, required: (positionFilter !== 'All'),
                            include: [{ model: Category, as: 'category', attributes: ['name'] }]
      	                    }]
                    }
                ],
                ...baseQueryOptions 
            });

            // รวมผลลัพธ์
            const combinedRecords = [
                ...groups.map(formatGroupRecord).filter(Boolean),
                ...singles.map(formatSingleRecord).filter(Boolean)
            ];

            // Sort ใน JS (เหมือนเดิม)
            const sorted = combinedRecords.sort((a, b) => {
                 const dateA = new Date(a.date);
                 const dateB = new Date(b.date);
                 switch (sortBy) {
                     case "date_asc": return dateA - dateB;
                     case "score_asc": return (a.total || 0) - (b.total || 0);
                     case "score_desc": return (b.total || 0) - (a.total || 0);
                     case "date_desc": default: return dateB - dateA;
                 }
            });

            totalCount = sorted.length;
            allRecords = sorted.slice(offset, offset + limit);
        }

        // --- 4. Send Response ---
        res.status(200).json({ 
            records: allRecords, 
            totalPages: Math.max(1, Math.ceil(totalCount / limit)),
            totalRecords: totalCount
        });
        
    } catch (error) {
        console.error("Error in getAnalysisRecords:", error.stack);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] GET /api/admin/analysis/:id - ดึงข้อมูลละเอียดสำหรับ View Modal
 */
exports.getSingleRecordDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (isUUID(id)) {
            // --- Group (InterviewSession) ---
            // (ส่วนนี้ถูกต้องอยู่แล้ว)
            const session = await InterviewSession.findByPk(id, {
                include: [
                    { model: User, as: 'user', attributes: ['firstName', 'lastName'] },
                    { model: JobPosition, as: 'position', attributes: ['title'] }
                ]
            });
            if (!session) return res.status(404).json({ message: "Group record not found." });

           const { summaryData } = session; // 💡 JSON ที่บันทึกโดย InterviewController
console.log("--- DEBUG GROUP DATA ---");
console.log(JSON.stringify(summaryData, null, 2));
            
            // 💡 แปลง subScores (1-5) ให้อยู่ใน Format ที่ Modal คาดหวัง
            const subQuestions = (summaryData?.questionAnalysis || []).map((qa, idx) => {
                let formattedScores = { technical: 0, communication: 0, confidence: 0 };
                (qa.subScores || []).forEach(s => {
                    // (ต้องเช็คชื่อ Criteria ให้ตรงกับที่ Gemini ส่งมา)
                    if (s.criteria.includes('เทคนิค')) formattedScores.technical = s.score;
                    if (s.criteria.includes('โครงสร้าง')) formattedScores.communication = s.score;
                    if (s.criteria.includes('มั่นใจ')) formattedScores.confidence = s.score;
                });
                
                // ❗️ คะแนน Total สำหรับ Bar chart ใน Modal (1-5)
                const totalScore = (formattedScores.technical + formattedScores.communication + formattedScores.confidence);

                return {
                    qid: `g-${id}-${idx}`,
                    question: qa.questionText,
                    answer: qa.userAnswer,
                    scores: formattedScores, // ❗️ { technical: 5, ... } (คะแนน 1-5)
                    total: totalScore,
                    insights: qa.aiRecommendation || 'ไม่มีข้อมูล Insights สำหรับคำถามนี้'
                };
            });

            const response = {
                id: session.id,
                type: "group",
                userName: session.user ? `${session.user.firstName} ${session.user.lastName}` : 'N/A',
                positionName: session.position?.title || 'N/A',
                date: session.createdAt,
                subQuestions: subQuestions,
                // ❗️ สร้าง dataสำหรับ chart (total คือผลรวมคะแนน 1-15 ไม่ใช่ %)
                groupAvgData: subQuestions.map((sq, idx) => ({ 
                    questionIndex: `Q${idx+1}`, 
                    avgScore: sq.total 
                }))
            };
            return res.status(200).json(response);

        } else {
            // --- Single (Answer) ---
            
            // ⭐️⭐️⭐️ [เริ่มการแก้ไข] ⭐️⭐️⭐️
            const answer = await Answer.findByPk(id, {
                include: [
                    { 
                        model: User, 
                        as: 'User', // ✅ [FIX 1] แก้ไข 'user' เป็น 'User' (ตัวใหญ่)
                        attributes: ['firstName', 'lastName'] 
                    },
                    { 
                        model: Question, 
                        as: 'Question', 
                        attributes: ['content'],
                        // ✅ [FIX 2] เพิ่มการ include JobPosition ที่ซ้อนอยู่
                        include: [{
                            model: JobPosition,
                            as: 'JobPosition', // (ตรวจสอบ Alias 'JobPosition' ใน Model Question ของคุณ)
                            attributes: ['title']
                        }]
                    }
                ]
            });
            // ⭐️⭐️⭐️ [สิ้นสุดการแก้ไข] ⭐️⭐️⭐️

            if (!answer) return res.status(404).json({ message: "Single record not found." });
            
            const analysis = answer.analysisResult || {};
console.log("--- DEBUG SINGLE DATA ---");
console.log(JSON.stringify(analysis, null, 2));
            let formattedScores = { technical: 0, communication: 0, confidence: 0 };
            
            // 💡 แปลง subScores (1-5) ให้เป็น object ที่ Modal คาดหวัง
            (analysis.subScores || []).forEach(s => {
                // (ต้องเช็คชื่อ Criteria ให้ตรงกับที่ Gemini ส่งมา)
                if (s.criteria.includes('เทคนิค')) formattedScores.technical = s.score;
                if (s.criteria.includes('โครงสร้าง')) formattedScores.communication = s.score;
                if (s.criteria.includes('มั่นใจ')) formattedScores.confidence = s.score;
            });

            const response = {
                id: answer.id,
                type: "single",
                // ✅ [FIX 3] เปลี่ยน answer.user เป็น answer.User (ตัวใหญ่)
                userName: answer.User ? `${answer.User.firstName} ${answer.User.lastName}` : 'N/A',
                // ✅ [FIX 4] เปลี่ยนการเข้าถึง positionName
                positionName: answer.Question?.JobPosition?.title || 'N/A',
                date: answer.createdAt,
                question: answer.Question?.content || 'N/A',
                answer: answer.answerText,
                scores: formattedScores, // ❗️ { technical: 5, ... } (คะแนน 1-5)
                insights: analysis.aiRecommendation || 'No insights'
            };
            return res.status(200).json(response);
        }

    } catch (error) {
        // ✅ [FIX 5] Log error stack เต็มๆ ลง console แต่ส่ง message ทั่วไปกลับไป
        console.error("Error in getSingleRecordDetails:", error.stack); 
        res.status(500).json({ message: "Server error: Failed to retrieve record details." });
    }
};

/**
 * [Admin] PUT /api/admin/analysis/:id - อัปเดตข้อมูล Score/Insights จาก Edit Modal
 */
exports.updateAnalysis = async (req, res) => {
    try {
        const { id } = req.params;
        const { answer: answerText, scores, insights } = req.body; // ❗️ 'scores' คือ { technical: X, ... }

        if (isUUID(id)) {
            // Frontend (ตามโค้ดตัวอย่าง) ไม่รองรับการ Edit Group
            return res.status(400).json({ message: "Editing group interviews is not supported." });
            
        } else {
            // --- Single (Answer) ---
            const record = await Answer.findByPk(id);
            if (!record) return res.status(404).json({ message: "Single record not found." });
            
            // 💡 แปลง { technical: X, ... } กลับไปเป็น Array 'subScores' (1-5)
            // (ต้องเช็คชื่อ Criteria ให้ตรงกับที่ Gemini ใช้)
            const newSubScores = [
                { criteria: "Technical Skill", score: scores.technical || 0 },
                { criteria: "Communication", score: scores.communication || 0 },
                { criteria: "Confidence", score: scores.confidence || 0 }
            ];

            const newAnalysisResult = {
                ...(record.analysisResult || {}),
                subScores: newSubScores, // ❗️ อัปเดต subScores
                aiRecommendation: insights, // ❗️ อัปเดต insights
            };

            await record.update({
                answerText: answerText, // ❗️ อัปเดตคำตอบ (ถ้ามีการแก้ไข)
                analysisResult: newAnalysisResult // ❗️ อัปเดต JSON
            });
            
            res.status(200).json({ message: "Analysis updated." });
        }
    } catch (error) {
        console.error("Error in updateAnalysis:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] DELETE /api/admin/analysis/:id - ลบรายการวิเคราะห์ (คำตอบ)
 */
exports.deleteRecord = async (req, res) => {
    try {
        const { id } = req.params;

        if (isUUID(id)) {
            // Group (InterviewSession)
            const deleted = await InterviewSession.destroy({ where: { id: id } });
            if (deleted === 0) return res.status(404).json({ message: "Group record not found." });
            // ❗️ ต้องตั้งค่า 'onDelete: CASCADE' ใน Model เพื่อลบ Answers/Evaluations ที่เกี่ยวข้อง
        } else {
            // Single (Answer)
            const deleted = await Answer.destroy({ where: { id: id } });
            if (deleted === 0) return res.status(404).json({ message: "Single record not found." });
            // ❗️ ต้องตั้งค่า 'onDelete: CASCADE' ใน Model เพื่อลบ Evaluations/Metrics ที่เกี่ยวข้อง
        }
        
        res.status(200).json({ message: "Analysis record deleted." });
    } catch (error) {
        console.error("Error in deleteRecord:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] GET /api/admin/analysis/export - Export CSV
 */
exports.exportAnalysisCSV = async (req, res) => {
    try {
        // 1. Fetch ALL data
        const groups = await InterviewSession.findAll({
            where: { status: 'COMPLETED' },
            include: [ { model: User, as: 'user' }, { model: JobPosition, as: 'position' } ]
        });
        const singles = await Answer.findAll({
            where: { sessionId: null, analysisResult: { [Op.ne]: null } },
            include: [ { model: User, as: 'user' }, { model: Question, as: 'Question' } ]
        });

        // 2. Format
        const formattedGroups = groups.map(formatGroupRecord).filter(Boolean);
        const formattedSingles = singles.map(formatSingleRecord).filter(Boolean);
        const allRecords = [...formattedGroups, ...formattedSingles];
        
        if (allRecords.length === 0) {
            return res.status(404).json({ message: "No data to export." });
        }

        // 3. Format for CSV
        const csvData = allRecords.map(r => ({
            id: r.id,
            type: r.type,
            user_name: r.userName,
            position: r.positionName,
            date: new Date(r.date).toLocaleDateString(),
            score_percent: r.total,
            question_or_group: r.type === 'single' ? r.question.replace(/,/g, '') : r.groupName, // (ลบ comma กัน CSV เพี้ยน)
            skills: (r.skills || []).join(';')
        }));

        const json2csvParser = new Parser();
        const csv = json2csvParser.parse(csvData);

        res.header('Content-Type', 'text/csv');
        res.attachment('answer_analysis_export.csv');
        res.send(csv);

    } catch (error) {
        console.error("Error in exportAnalysisCSV:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};


// ==========================================================
// 3. Exports (รวม 9 ฟังก์ชัน)
// ==========================================================
module.exports = {
    // Routes สำหรับ User (Analysis/Polling)
    checkSessionStatus,
    submitSingleQuestionAnswer,
    getSingleQuestionAnalysisSummary,
    
    // Routes สำหรับ Admin
    getAnalysisRecords: exports.getAnalysisRecords,
    getAnalysisSummary: exports.getAnalysisSummary,
    getSingleRecordDetails: exports.getSingleRecordDetails,
    updateAnalysis: exports.updateAnalysis,
    deleteRecord: exports.deleteRecord,
    exportAnalysisCSV: exports.exportAnalysisCSV
};