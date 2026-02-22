// ⬇️ Import Models และ Op
const { Op } = require('sequelize'); 
const { Question, JobPosition, User } = require('../models'); 
const { sequelize } = require('../models'); 

// ==========================================================
// 1. Functions (ส่วนนี้เหมือนเดิม)
// ==========================================================

/**
 * GET /api/questions/position/:positionId
 */
exports.getQuestionsByPosition = async (req, res) => {
    try {
        const { positionId } = req.params;
        const position = await JobPosition.findByPk(positionId);
        if (!position) {
            return res.status(404).json({ message: "JobPosition not found" });
        }

        const questions = await Question.findAll({
            where: { positionId: positionId },
            include: [{ 
                model: JobPosition,
                as: 'JobPosition', // ✅ เพิ่มบรรทัดนี้
                attributes: ['title'] 
            }],
            order: [['type', 'ASC']]
        });
        
        res.status(200).json(questions);
    } catch (error) {
        console.error("Error in getQuestionsByPosition:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * GET /api/questions/role/:roleName
 */
exports.getQuestionBankByRole = async (req, res) => {
    try {
        // 1. ✅ แก้ไขการเข้าถึง parameter ให้ตรงกับชื่อใน Route (:role)
        const roleTitle = req.params.role; 
console.log("Backend received roleTitle:", roleTitle);
        // 2. ค้นหา JobPosition ID จากชื่อตำแหน่ง (roleTitle)
        const position = await JobPosition.findOne({
            where: { title: roleTitle },
            attributes: ['id'] // ดึงเฉพาะ ID เท่านั้น
        });

        // 3. 🛡️ จัดการเมื่อไม่พบตำแหน่งงาน (ป้องกัน Error 500)
        if (!position) {
            return res.status(404).json({ message: `ไม่พบตำแหน่งงานชื่อ "${roleTitle}"` });
        }

        // 4. ใช้ JobPositionId ในการกรองคำถาม
        const jobPositionId = position.id;
        
        const questions = await Question.findAll({
        where: { 
            positionId: position.id // ⭐️ [แก้ไข] ใช้ชื่อคอลัมน์ Foreign Key ที่ถูกต้อง
        },
        include: [{
            model: JobPosition,
            as: 'JobPosition', // ⬅️ ต้องมั่นใจว่า alias นี้ถูกกำหนด
            attributes: ['id', 'title'] 
        }],
        order: [['type', 'ASC'], ['createdAt', 'DESC']]
    });

    res.status(200).json(questions);
} catch (error) {
        console.error("Error in getQuestionBankByRole:", error);
        // 🎯 [แก้ไข] ส่ง Error ที่มาจาก Sequelize กลับไปให้ Frontend
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * GET /api/questions/:id
 */
exports.getSingleQuestionById = async (req, res) => {
    try {
        const { questionId } = req.params; // ⭐️ แก้ไขเป็น questionId
        const question = await Question.findByPk(questionId, { // ⭐️ แก้ไขเป็น questionId
            include: [
                { 
                    model: JobPosition, 
                    as: 'JobPosition', // ✅ ต้องกำหนด as: 'JobPosition'
                    attributes: ['id', 'title'] 
                },
                { 
                    model: User, 
                    as: 'Creator', // ✅ ต้องกำหนด as: 'Creator'
                    attributes: ['id', 'firstName', 'lastName'] 
                }
            ]
        });

        if (!question) {
            return res.status(404).json({ message: "Question not found" });
        }

        const responseData = {
            id: question.id,
            content: question.content,
            type: question.type,
            roleTitle: question.JobPosition ? question.JobPosition.title : question.role,

            // 1. รวม Short/Long เป็น Object เดียวตามที่ Frontend หวัง
            exampleAnswer: {
                short: question.exampleAnswerShort || null,
                long: question.exampleAnswerLong || null
            },
        };

        res.status(200).json(responseData); // ⭐️ ส่งข้อมูลที่แปลงแล้ว
    } catch (error) {
        console.error("Error in getSingleQuestionById:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }   
};


// ==========================================================
// 3. Admin Functions (แก้ไข)
// ==========================================================

/**
 * [แก้ไข] GET /api/admin/questions - ดึงคำถามทั้งหมด
 */
exports.getAllQuestions = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, type, positionId, creatorId, sort } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let whereClause = {};
        if (search) {
            whereClause.content = { [Op.like]: `%${search}%` };
        }
        if (type && type !== 'All') {
            whereClause.type = type;
        }
        if (positionId && positionId !== 'All') {
            whereClause.positionId = positionId;
        }
        
        // ⭐️ 1. แก้ไขจุดที่ 1: เปลี่ยน 'creatorId' เป็น 'createdBy'
        if (req.user.role === 'admin' && creatorId && creatorId !== 'All') {
            whereClause.createdBy = creatorId; // 👈 แก้ไขที่นี่
        }

        let orderClause = [];
        if (sort === 'created_asc') {
            orderClause.push(['createdAt', 'ASC']);
        } else {
            orderClause.push(['createdAt', 'DESC']);
        }

        const { count, rows } = await Question.findAndCountAll({
            where: whereClause,
            
            attributes: [
                'id',
                'content',
                'type',
                'positionId',
                // ⭐️ 2. แก้ไขจุดที่ 2: เปลี่ยน 'creatorId' เป็น 'createdBy'
                'createdBy', // 👈 แก้ไขที่นี่
                'createdAt',
                'exampleAnswerShort',
                'exampleAnswerLong'
            ],

            include: [
                {
                    model: JobPosition, 
                    as: 'JobPosition',
                    attributes: ['title']
                },
                {
                    model: User, 
                    as: 'Creator', 
                    attributes: ['firstName', 'lastName'] 
                }
            ],
            limit: parseInt(limit),
            offset: offset,
            order: orderClause
        });

        res.status(200).json({ 
            questions: rows, 
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            totalQuestions: count
        });

    } catch (error) {
        console.error("Error in getAllQuestions:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
/**
 * [แก้ไข] GET /api/admin/questions/meta - ดึงข้อมูลสรุป
 */
exports.getQuestionMeta = async (req, res) => {
    try {
        const totalQuestions = await Question.count();

        // (ส่วน Pie Chart)
        const categoriesRaw = await Question.findAll({
            attributes: ['type', [sequelize.fn('COUNT', sequelize.col('type')), 'count']],
            group: ['type'],
            raw: true
        });
        const categoryDistribution = categoriesRaw.map(item => ({
            name: item.type,
            value: Number(item.count)
        }));

        // (ส่วน Categories)
        const availableCategories = (await Question.findAll({
            attributes: [[sequelize.fn('DISTINCT', sequelize.col('type')), 'type']],
            order: [['type', 'ASC']]
        })).map(item => item.type);

        // (ส่วน Positions)
       const availablePositions = await JobPosition.findAll({
            attributes: ['id', 'title'],
            order: [['title', 'ASC']]
        });
        
        let creatorsList = []; 

        if (req.user.role === 'admin') {
         
            const availableAdmins = await User.findAll({
                attributes: ['id', 'firstName', 'lastName'],
                where: {
                    role: 'admin'
                },
                order: [['firstName', 'ASC'], ['lastName', 'ASC']] 
            });
            
            // ⭐️⭐️ [จุดที่แก้ไข 2] ⭐️⭐️
            // ประกอบร่าง `firstName` และ `lastName` (จากเดิมใช้ u.fullName ที่ไม่มีอยู่)
            creatorsList = availableAdmins.map(u => ({
                id: u.id,
                fullName: `${u.firstName || ''} ${u.lastName || ''}`.trim()
            }));
        }
        res.status(200).json({ 
            totalQuestions: totalQuestions, 
            categoryDistribution: categoryDistribution, 
            availableCategories: availableCategories, 
            availablePositions: availablePositions, 
            availableCreators: creatorsList 
        });

    } catch (error) {
        console.error("Error in getQuestionMeta:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [แก้ไข] POST /api/admin/questions - สร้างคำถามใหม่
 */
exports.createQuestion = async (req, res) => {
    try {
        const { content, type, exampleAnswerShort, exampleAnswerLong, positionId } = req.body;
        
        const creatorId = req.user.id; 

        if (!content || !type || !positionId || !creatorId) {
            return res.status(400).json({ message: "Missing required fields (content, type, positionId, creatorId)" });
        }

        const newQuestion = await Question.create({
            content,
            type,
            exampleAnswerShort,
            exampleAnswerLong,
            positionId,
            creatorId: creatorId 
        });

        // ⭐️⭐️ [จุดที่แก้ไข 1] ⭐️⭐️
        // Re-fetch ข้อมูลพร้อม include เพื่อให้ Frontend อัปเดต UI ได้ทันที
        const fullQuestionData = await Question.findByPk(newQuestion.id, {
            include: [
                { model: JobPosition, as: 'JobPosition', attributes: ['title'] },
                { model: User, as: 'Creator', attributes: ['firstName', 'lastName'] }
            ]
        });

        res.status(201).json({ message: "Question created successfully", question: fullQuestionData }); 
    } catch (error) {
        console.error("Error in createQuestion:", error);
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({ message: "Validation error", errors: error.errors.map(e => e.message) });
        }
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
/**
 * [แก้ไข] PUT /api/admin/questions/:id - อัปเดตคำถาม
 */
exports.updateQuestion = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body; 
        
        delete updateData.creatorId; 

        const question = await Question.findByPk(id);

        if (!question) {
            return res.status(404).json({ message: "Question not found" });
        }

        await question.update(updateData);

        // ⭐️⭐️ [จุดที่แก้ไข 1] ⭐️⭐️
        // Re-fetch ข้อมูลพร้อม include เพื่อให้ Frontend อัปเดต UI ได้ทันที
        const fullQuestionData = await Question.findByPk(id, {
            include: [
                { model: JobPosition, as: 'JobPosition', attributes: ['title'] },
                { model: User, as: 'Creator', attributes: ['firstName', 'lastName'] }
            ]
        });

        res.status(200).json({ message: "Question updated successfully", question: fullQuestionData }); 
    } catch (error) {
        console.error("Error in updateQuestion:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [แก้ไข] DELETE /api/admin/questions/:id - ลบคำถาม
 */
exports.deleteQuestion = async (req, res) => {
    try {
        const { id } = req.params;
        const question = await Question.findByPk(id);

        if (!question) {
            return res.status(404).json({ message: "Question not found" });
        }
        
        await question.destroy();

        res.status(200).json({ message: "Question deleted successfully" });
    } catch (error) {
        console.error("Error in deleteQuestion:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
