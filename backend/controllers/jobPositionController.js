// controllers/jobPositionController.js

// 🎯 Import necessary models and operators
const { JobPosition, Category, User, Question, InterviewSession, sequelize } = require('../models');
const { Op, fn, col, literal } = require('sequelize');

// 🔑 [NEW HELPER] Helper function: สร้างโครงสร้างข้อมูลให้เหมือนกับที่ Frontend คาดหวัง
const formatCareerData = (position) => {
    // 💡 สมมติว่า position ถูกส่งมาเป็น Plain Object (p.get({ plain: true }))
    return {
        id: position.id,
        // Frontend ใช้ 'name' แต่ Model ใช้ 'title'
        name: position.title, 
        description: position.description,
        // Frontend คาดหวัง 'positions' (จำนวนตำแหน่ง)
        positions: position.positionCount || 0, 
        // Frontend ใช้ 'skills' ที่เป็น Array of String (ใช้ recommendedSkills จาก Model)
        // ✅ FIX 1: ตัด Logic การ Split String ออก เพราะตอนนี้ recommendedSkills ควรเป็น Array/Object อยู่แล้ว (DataType.JSON)
        skills: position.recommendedSkills || [], 
        // Frontend ใช้ 'trend' สำหรับ Pie Chart (ใช้ skills เดิมจาก Model)
        trend: position.skills || [], 
        // กำหนดสีตาม Category (Category.name มาจากการ Join)
        // 🔑 [FIX] ตรวจสอบ category.name
        color: position.category && position.category.name === 'Information Technology' ? '#3b82f6' : 
               position.category && position.category.name === 'Design & Creative' ? '#f97316' :
               position.category && position.category.name === 'Marketing & Business' ? '#10b981' : '#6b7280', 
    };
};

// ==========================================================
// 1. Route for User-Facing Feature
// ==========================================================

/**
 * GET /api/positions/:categoryId - Fetch positions by Category ID
 */
const getPositionsByCategory = async (req, res) => {
    try {
        const positions = await JobPosition.findAll({
            where: { categoryId: req.params.categoryId },
            attributes: ['id', 'title'],
            order: [['title', 'ASC']]
        });
        
        if (!positions || positions.length === 0) {
            return res.status(404).json({ message: 'No positions found for this category.' });
        }

        res.status(200).json(positions);
    } catch (error) {
        console.error("Error fetching job positions:", error);
        res.status(500).json({ message: "Failed to fetch job positions." });
    }
};

const getPositionMetaAdmin = async (req, res) => {
    try {
        // 1. นับจำนวนรวมทั้งหมด
        const totalPositions = await JobPosition.count();
        const totalCategories = await Category.count();

        // 2. ตำแหน่งที่มีคำถาม
        const positionsWithQuestions = await JobPosition.count({
            distinct: true,
            include: [{
                model: Question,
                attributes: [],
                required: true, 
                as: 'Questions' 
            }]
        });

        // 3. การกระจายคำถามตามตำแหน่ง (สำหรับ Bar Chart)
        const questionDistributionRaw = await JobPosition.findAll({
            attributes: [
                ['title', 'name'],
                [literal('(SELECT COUNT(*) FROM "Questions" WHERE "Questions"."positionId" = "JobPosition"."id")'), 'questions']
            ],
            where: literal('(SELECT COUNT(*) FROM "Questions" WHERE "Questions"."positionId" = "JobPosition"."id") > 0'),
            order: [[literal('questions'), 'DESC']],
        });
        const questionDistribution = questionDistributionRaw.map(p => p.get({ plain: true }));

        // 4. ตัวเลือก Filter
        const availableCategories = (await Category.findAll({ attributes: ['name'] })).map(c => c.name);
        
        // 🚀 💡💡 FIX 1 & 2: แก้ "username" และ "isCreator" 💡💡
        const availableCreators = (await User.findAll({ 
            attributes: ['id', 'firstName', 'lastName'], // 💡 FIX 1: เปลี่ยน 'username' เป็น 'firstName', 'lastName'
            where: { role: 'admin' } // 💡 FIX 2: เปลี่ยน 'isCreator: true' เป็น 'role: 'admin''
        })).map(u => u.fullName); // 💡 FIX 1: ใช้ Virtual Field 'fullName' (จาก User.js)

        res.status(200).json({ 
            totalPositions, 
            totalCategories, 
            positionsWithQuestions,
            questionDistribution, 
            availableCategories, 
            availableCreators
        });
    } catch (error) {
        console.error("Error in getPositionMetaAdmin:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const getAllPositionsAdmin = async (req, res) => {
    try {
        const { search, category, creator, sort, page } = req.query;
        const limit = parseInt(req.query.limit) || 6; // Use a default if not provided
        const pageNumber = parseInt(page) || 1;
        const offset = (pageNumber - 1) * limit;

        // 1. Where Clause for Search
        const where = {};
        if (search) {
            where[Op.or] = [
                { title: { [Op.like]: `%${search}%` } },
                { description: { [Op.like]: `%${search}%` } },
                // Search ใน Field skills (ซึ่งเป็น JSON)
                literal(`"JobPosition"."skills"::text LIKE '%${search}%'`)
            ];
        }

        // 2. Include Clauses for Filtering (Category & Creator)
        const categoryInclude = {
            model: Category,
            attributes: [], // Remove 'name' - will fetch in main attributes
            required: false,
            as: 'category'
        };
        if (category && category !== "All") {
            categoryInclude.required = true; // Change to INNER JOIN
            categoryInclude.where = { name: category };
        }

        const creatorInclude = {
            model: User,
            attributes: ['id', 'firstName', 'lastName'],
            required: false,
            as: 'Creator'
        };
        if (creator && creator !== "All") {
            creatorInclude.required = true; // Change to INNER JOIN
            creatorInclude.where = sequelize.where(
                sequelize.fn('concat', sequelize.col('"Creator"."firstName"'), ' ', sequelize.col('"Creator"."lastName"')),
                creator
            );
        }

        // 3. Order Clause
        let order = [];
        if (sort === "position_desc") order.push(['title', 'DESC']);
        else if (sort === "position_asc") order.push(['title', 'ASC']);
        else if (sort === "created_desc") order.push(['createdAt', 'DESC']);
        else if (sort === "created_asc") order.push(['createdAt', 'ASC']);
        else if (sort === "questions_desc") order.push([literal('"questionCount"'), 'DESC']);
        else if (sort === "questions_asc") order.push([literal('"questionCount"'), 'ASC']);
        else order.push(['title', 'ASC']); // Default sort

        // 4. Dynamic Group Clause
       const group = [
            'JobPosition.id', // Group ตาม PK ของตารางหลัก
            'category.id',    // Group ตาม FK และคอลัมน์ที่แสดงผล
            'category.name',
            'Creator.id',     // ⭐️ เพิ่ม Creator เข้าไปใน Group เสมอ
            'Creator.firstName',
            'Creator.lastName'
        ];

        // 5. Fetch Data
        const result = await JobPosition.findAndCountAll({
            where,
            limit,
            offset,
            include: [
                categoryInclude,
                creatorInclude,
            ],
            attributes: [
                'id',
                'title',
                'description',
                'skills',
                'createdAt', // 👈 Keep original createdAt
                'updatedAt',
                [sequelize.col('category.name'), 'categoryName'],
                [literal('(SELECT COUNT(*) FROM "Questions" AS "QuestionJoins" WHERE "QuestionJoins"."positionId" = "JobPosition"."id")'), 'questionCount']
            ],
            group: group,
            order: order,
            distinct: true,
            subQuery: false
        });

        const totalItems = Array.isArray(result.count) ? result.count.length : result.count;
        const totalPages = Math.ceil(totalItems / limit);

        // 6. Map results for Frontend
        const positions = result.rows.map(row => {
            const plainRow = row.get({ plain: true });
            const creatorName = row.Creator ? `${row.Creator.firstName || ''} ${row.Creator.lastName || ''}`.trim() : '-';

            return {
                id: plainRow.id,
                categoryName: plainRow.categoryName || 'N/A',
                title: plainRow.title,
                description: plainRow.description,
                skills: plainRow.skills,
                questionCount: parseInt(plainRow.questionCount || 0),
                createdAt: plainRow.createdAt, // 👈 Send original createdAt
                creatorName: creatorName
            };
        });

        res.status(200).json({
            positions: positions,
            totalPages: totalPages,
            currentPage: pageNumber,
            totalItems: totalItems
        });
    } catch (error) {
        console.error("Error in getAllPositionsAdmin:", error);
        res.status(500).json({ message: "Server error fetching positions", error: error.message });
    }
};

const createPositionAdmin = async (req, res) => {
    try {
        // 1. Get data from the frontend request body
        // ✅ เพิ่ม Fields ใหม่เข้ามารับค่า
        const { title, description, skills, recommendedSkills, careerPath, salaryRange, category } = req.body;
        const userId = req.user.id; // Admin user ID from authMiddleware

        // 2. [Important] Convert Category name (String) back to categoryId (Number)
        const foundCategory = await Category.findOne({ where: { name: category } });
        if (!foundCategory) {
            // If the category name sent from frontend doesn't exist in DB
            return res.status(400).json({ message: `Invalid category name provided: "${category}"` });
        }

        // 3. Create the new entry in the JobPosition table
        const newPosition = await JobPosition.create({
            title: title,
            description: description,
            // 🌟 ส่งค่า JSON/Array เข้าไปตรงๆ ตาม DataType ที่ตั้งไว้
            skills: skills, 
            recommendedSkills: recommendedSkills,
            careerPath: careerPath,
            salaryRange: salaryRange,
            categoryId: foundCategory.id, // Use the found category ID
            createdBy: userId // Link to the admin user who created it
        });

        // 4. Send back the newly created position data with status 201 (Created)
        res.status(201).json(newPosition);

    } catch (error) {
        console.error("Error in createPositionAdmin:", error);
        // 5. Handle potential errors (like duplicate title)
        if (error.name === 'SequelizeUniqueConstraintError') {
            // Check if the error is specifically about the 'title' field if you have a unique constraint on it
            const isTitleError = error.errors?.some(err => err.path === 'title');
            if (isTitleError) {
                 return res.status(400).json({ message: "A position with this title already exists." });
            } else {
                 return res.status(400).json({ message: "Unique constraint violation.", detail: error.errors?.map(e => e.message) });
            }
        }
        if (error.name === 'SequelizeValidationError') {
             return res.status(400).json({ message: "Validation Error", errors: error.errors.map(e => e.message) });
        }
        // Generic server error for other issues
        res.status(500).json({ message: "Server error creating position", error: error.message });
    }
};

/**
 * [Admin] PUT /api/admin/positions/:id - Update a position
 */
// ✅ [FIXED] เพิ่ม Logic การอัปเดตข้อมูล
const updatePositionAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        // ✅ เพิ่ม Fields ใหม่เข้ามารับค่า
        const { title, description, skills, recommendedSkills, careerPath, salaryRange, category } = req.body;

        // 1. ค้นหา Position ที่จะแก้ไข
        const position = await JobPosition.findByPk(id);
        if (!position) {
            return res.status(404).json({ message: "Position not found." });
        }

        // 2. แปลงชื่อ Category (String) กลับไปเป็น categoryId (Number)
        const foundCategory = await Category.findOne({ where: { name: category } });
        if (!foundCategory) {
            return res.status(400).json({ message: "Invalid category name provided." });
        }

        // 3. อัปเดตข้อมูล
        await position.update({
            title: title,
            description: description,
            // 🌟 ส่งค่า JSON/Array เข้าไปตรงๆ ตาม DataType ที่ตั้งไว้
            skills: skills, 
            recommendedSkills: recommendedSkills,
            careerPath: careerPath,
            salaryRange: salaryRange,
            categoryId: foundCategory.id
        });

        res.status(200).json(position); // 👈 ส่งข้อมูลที่อัปเดตแล้วกลับไป

    } catch (error) {
        console.error("Error in updatePositionAdmin:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "A position with this title already exists." });
        }
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] DELETE /api/admin/positions/:id - Delete a position
 */
// ✅ [FIXED] เพิ่ม Logic การลบข้อมูล
const deletePositionAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. ค้นหา Position ที่จะลบ
        const position = await JobPosition.findByPk(id);
        if (!position) {
            return res.status(404).json({ message: "Position not found." });
        }

        // 2. [สำคัญ] จัดการ Foreign Key ก่อนลบ
        // ตั้งค่าให้คำถาม (Questions) ที่เคยผูกกับ Position นี้เป็น null (หรือลบ)
        await Question.update({ positionId: null }, { where: { positionId: id } });
        // ลบ InterviewSession ที่ผูกกับ Position นี้
        await InterviewSession.destroy({ where: { positionId: id } });
        
        await position.destroy();

        res.status(200).json({ message: "Position deleted successfully." }); // 👈 ส่งข้อความยืนยัน

    } catch (error) {
        console.error("Error in deletePositionAdmin:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] POST /api/admin/positions/:id/assign-questions - Assign questions to a position
 */
// ⚠️ [Not Fixed] ฟังก์ชันนี้ยังต้องทำ Logic เพิ่มเติม
const assignQuestionsToPositionAdmin = async (req, res) => {
    try {
        // (TODO: 1. ดึง questionIds จาก req.body)
        // (TODO: 2. ใช้ Question.update({ positionId: req.params.id }, { where: { id: [ ...questionIds ] } }))
        res.status(200).json({ message: "Questions assigned (Logic not implemented)" });
    } catch (error) {
        console.error("Error in assignQuestionsToPositionAdmin:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

/**
 * [Admin] GET /api/admin/positions/export - Export positions to CSV
 */
// ⚠️ [Not Fixed] ฟังก์ชันนี้ยังต้องทำ Logic เพิ่มเติม
const exportPositionsCSVAdmin = async (req, res) => {
    try {
        // (TODO: 1. ดึงข้อมูลทั้งหมดโดยใช้ Logic คล้ายๆ getAllPositionsAdmin แต่ไม่แบ่งหน้า)
        // (TODO: 2. แปลง JSON เป็น CSV ด้วย library 'json2csv' หรือทำเอง)
        res.header('Content-Type', 'text/csv');
        res.attachment('positions_export.csv');
        res.send('id,category,position\nJOB-00,Test,Tester'); // 👈 ยังเป็นข้อมูลจำลอง
    } catch (error) {
        console.error("Error in exportPositionsCSVAdmin:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

exports.getCareerPaths = async (req, res) => {
    try {
        const { search = '', category = 'All' } = req.query;

        const categoryInclude = {
            model: Category,
            as: 'category', 
            attributes: ['name'],
            required: false // LEFT JOIN เสมอ
        };

        const whereClause = {};
        
        // 1. Filter by Category Name (ต้อง Join)
        if (category !== 'All') {
            categoryInclude.where = { name: category };
            categoryInclude.required = true; // INNER JOIN ถ้ามีการ Filter
        }

        // 2. Search (ค้นหาจากชื่อและคำอธิบาย)
        if (search) {
            const searchCondition = { [Op.iLike]: `%${search}%` };
            whereClause[Op.or] = [
                { title: searchCondition },
                { description: searchCondition },
            ];
        }

        // 3. กำหนด Group Clause ที่จำเป็นสำหรับการใช้ Aggregation (COUNT)
        // ต้อง Group ตาม PK และคอลัมน์ที่ไม่ได้อยู่ในฟังก์ชัน Aggregation
        const groupClause = [
            'JobPosition.id', 
            'category.id', 
            'category.name' // ต้อง Group ตามคอลัมน์ที่ Join เข้ามาด้วย
        ];
        
        const positions = await JobPosition.findAll({
            where: whereClause,
            include: [categoryInclude],
            attributes: [
                'id', 
                'title', 
                'description', 
                'recommendedSkills', 
                'skills', 
                // นับจำนวนตำแหน่งงานที่มี categoryId เดียวกัน
                [literal('(SELECT COUNT(*) FROM "JobPositions" AS "PositionCount" WHERE "PositionCount"."categoryId" = "JobPosition"."categoryId")'), 'positionCount'] 
            ],
            order: [['title', 'ASC']],
            // ✅ FIX: เพิ่ม GROUP BY clause ที่จำเป็น
            group: groupClause 
        });

        // Format data to match Frontend expectation
        const formattedCareers = positions.map(p => formatCareerData(p.get({ plain: true })));

        res.status(200).json(formattedCareers);

    } catch (error) {
        console.error("Error in getCareerPaths:", error);
        // หากเกิด Error จาก Database (เช่น Aggregation Error) จะถูกจับที่นี่และส่ง 500 กลับไป
        res.status(500).json({ 
            message: "Failed to fetch career paths due to a server error.", 
            detail: error.message 
        });
    }
};

/**
 * GET /api/positions/:id - ดึงรายละเอียดตำแหน่งงานเดียวตาม ID
 */
const getPositionDetails = async (req, res) => {
    try {
        const { id } = req.params;

        const position = await JobPosition.findByPk(id, {
            // 💡 เราควรดึงข้อมูล Category และ Creator มาแสดงด้วย
            include: [
                { model: Category, as: 'category', attributes: ['name'] },
                { model: User, as: 'Creator', attributes: ['firstName', 'lastName'] },
            ],
            // 💡 ดึงฟิลด์ทั้งหมด รวมถึงฟิลด์ใหม่ๆ เช่น careerPath, salaryRange
            attributes: [
                'id', 'title', 'description', 'skills', 
                'recommendedSkills', 'careerPath', 'salaryRange', 
                'createdAt'
            ]
        });

        if (!position) {
            return res.status(404).json({ message: 'Job Position not found.' });
        }

        // 💡 แปลงเป็น Plain Object เพื่อเพิ่มความทนทาน
        const plainPosition = position.get({ plain: true });

        // 🌟 [TODO]: อาจจะต้อง format ข้อมูลให้สอดคล้องกับ Frontend ที่ต้องการ

        res.status(200).json(plainPosition);
    } catch (error) {
        console.error("Error fetching position details:", error);
        res.status(500).json({ message: "Failed to fetch position details.", error: error.message });
    }
};
// ==========================================================
// 3. Exports (Include all 8 functions)
// ==========================================================
module.exports = {
    getPositionsByCategory,
    getPositionMetaAdmin,
    getAllPositionsAdmin,
    createPositionAdmin,
    updatePositionAdmin,
    deletePositionAdmin,
    assignQuestionsToPositionAdmin,
    exportPositionsCSVAdmin,
getPositionDetails,
    getCareerPaths: exports.getCareerPaths
};