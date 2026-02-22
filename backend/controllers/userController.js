const bcrypt = require('bcryptjs');
const { stringify } = require('csv-stringify'); 
const db = require('../models'); 
const { User, InterviewSession } = db; 
const { Op } = db.Sequelize; 
const sequelize = db.sequelize;

// **********************************************
// ⭐️ เพิ่ม: Helper function สำหรับจัดรูปแบบวันที่ ⭐️
// **********************************************
/**
 * Helper function to format date
 * @param {Date} date
 * @param {boolean} includeTime
 * @returns {string} Formatted date string (e.g., ต.ค. 20, 2025)
 */
const formatDate = (date, includeTime = false) => {
    if (!date) return '';
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        timeZone: 'Asia/Bangkok' // เพิ่มเพื่อให้แน่ใจว่าเวลาถูกต้อง
    };
    if (includeTime) {
        options.hour = '2-digit';
        options.minute = '2-digit';
        options.second = '2-digit';
        options.hour12 = false; // ใช้รูปแบบ 24 ชั่วโมง
    }
    return date.toLocaleDateString('th-TH', options);
};
// ====================================================
// 1. USER Routes (สำหรับผู้ใช้จัดการโปรไฟล์ตัวเอง)
// ====================================================

// GET /api/user/profile
exports.getUserProfile = async (req, res) => {
    try {
        const userProfile = {
            id: req.user.id,
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            email: req.user.email,
            bio: req.user.bio,
            profilePictureUrl: req.user.profilePictureUrl,
        };
        res.status(200).json(userProfile);
    } catch (error) {
        console.error('!!! ERROR inside getUserProfile:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// PUT /api/user/profile
// PUT /api/user/profile
exports.updateUserProfile = async (req, res) => {
    try {
        const { firstName, lastName, bio } = req.body;
        const user = await User.findByPk(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
        }

        user.firstName = firstName || user.firstName; 
        if (lastName !== undefined) user.lastName = lastName;
        if (bio !== undefined) user.bio = bio;

        if (req.file) {
            user.profilePictureUrl = `/uploads/${req.file.filename}`; 
        }

        await user.save();
        
        // 3. ส่ง Response กลับไป
        // 🌟 [FIX]: เรียกใช้ฟังก์ชันที่ถูก Import แล้ว
        res.status(200).json({ 
            message: 'อัปเดตโปรไฟล์สำเร็จ', 
            user: formatUserResponse(user) // ⬅️ ตอนนี้สามารถเรียกใช้ได้แล้ว
        });

    } catch (error) {
        console.error("Error updating profile:", error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการอัปเดตโปรไฟล์', error: error.message });
    }
};

// POST /api/user/change-password
exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;
        const user = await User.findByPk(req.user.id);

        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'รหัสผ่านเดิมไม่ถูกต้อง' });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();
        res.status(200).json({ message: 'เปลี่ยนรหัสผ่านสำเร็จ' });

    } catch (error) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน' });
    }
};

// DELETE /api/user/delete-account
exports.deleteAccount = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id);
        await user.destroy();
        res.status(200).json({ message: 'ลบบัญชีสำเร็จ' });
    } catch (error) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการลบบัญชี' });
    }
};
// ====================================================
// 2. ADMIN Routes (สำหรับแอดมินจัดการผู้ใช้ทั้งหมด)
// ====================================================

// GET /api/admin/users/summary
exports.getUserSummary = async (req, res) => {
    try {
        const total = await User.count({ where: { role: { [Op.ne]: 'admin' } } });
        
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const newThisWeek = await User.count({ 
            where: { 
                role: { [Op.ne]: 'admin' }, 
                createdAt: { [Op.gte]: oneWeekAgo }
            } 
        });

        // 💡 แก้ไข: นับ active/suspended จาก DB
        const statusCounts = await User.findAll({
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('status')), 'count']],
            where: { role: { [Op.ne]: 'admin' } },
            group: ['status'],
            raw: true
        });
        
        const activeItem = statusCounts.find(item => item.status === 'Active');
        const suspendedItem = statusCounts.find(item => item.status === 'Suspended');

        const active = activeItem ? parseInt(activeItem.count, 10) : 0; 
        const suspended = suspendedItem ? parseInt(suspendedItem.count, 10) : 0; 

        res.status(200).json({ 
            total, 
            active, 
            newThisWeek, 
            suspended 
        });
    } catch (error) {
        console.error("Error in getUserSummary:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET /api/admin/users
exports.getAllUsers = async (req, res) => {
    try {
        const { search, role, status, sort, page, limit } = req.query;
        console.log("Received status filter:", status);
        const pageSize = parseInt(limit, 10) || 6;
        const pageNumber = parseInt(page, 10) || 1;
        const offset = (pageNumber - 1) * pageSize;

        const whereClause = { role: { [Op.ne]: 'admin' } }; 
        
        if (role && role !== 'All') whereClause.role = role;

        // ⭐️ [เพิ่ม] ตรวจสอบและเพิ่มเงื่อนไข status
        if (status && status !== 'All') {
    whereClause.status = status;
}
        
        if (search) {
            whereClause[Op.or] = [
                { firstName: { [Op.iLike]: `%${search}%` } },
                { lastName: { [Op.iLike]: `%${search}%` } },
                { email: { [Op.iLike]: `%${search}%` } },
            ];
        }

        let order = [['createdAt', 'DESC']]; 
        
        switch (sort) {
            case 'registered_asc':
                order = [['createdAt', 'ASC']];
                break;
            case 'score_desc': // 💡 เพิ่มการเรียงตามคะแนนเฉลี่ย
                order = [[sequelize.literal('"avgScore"'), 'DESC']]; 
                break;
            case 'score_asc': // 💡 เพิ่มการเรียงตามคะแนนเฉลี่ย
                order = [[sequelize.literal('"avgScore"'), 'ASC']]; 
                break;
            default:
                break;
        }
console.log("Using whereClause:", JSON.stringify(whereClause, null, 2));
        const { count, rows } = await User.findAndCountAll({
            where: whereClause,
            limit: pageSize,
            offset: offset,
            order: order,
            // 🔑 การแก้ไข: ใช้ Literal และ Aggregate function เพื่อดึงข้อมูล Interviews และ Avg Score
            attributes: [
                'id', 'firstName', 'lastName', 'email', 'role', 'createdAt', 'updatedAt',
                'status', // **✅ ดึง Status**
                [sequelize.fn('COUNT', sequelize.col('interviewSessions.id')), 'interviewsCount'], // **✅ นับจำนวน Interviews**
                // ใช้ ROUND เพื่อปัดเศษคะแนนเฉลี่ย
                [sequelize.fn('ROUND', sequelize.fn('AVG', sequelize.col('interviewSessions.overallScore'))), 'avgScore'] // **✅ คำนวณ Avg Score**
            ],
            include: [{
                model: InterviewSession,
                as: 'interviewSessions', 
                attributes: [], // ไม่ต้องดึง Session data แต่ใช้สำหรับ Aggregate
                required: false, // ใช้ LEFT JOIN
                where: { overallScore: { [Op.ne]: null } } // กรองเฉพาะ Session ที่มีคะแนน
            }],
            group: ['User.id'], // **✅ ต้องใช้ GROUP BY**
            subQuery: false 
        });

        const totalPages = Math.ceil(count.length > 0 ? count.length : count / pageSize);
        const users = rows.map(user => {
            // 💡 ดึงค่าที่คำนวณจาก Literal/Aggregate
            const interviewsCount = parseInt(user.dataValues.interviewsCount, 10) || 0;
            // เนื่องจาก AVG อาจคืนค่าเป็น String, Null หรือ Number
            const avgScore = user.dataValues.avgScore ? Math.round(parseFloat(user.dataValues.avgScore)) : null; 
            
            // ✅ ใช้ formatDate ที่เพิ่มเข้ามา
            const formattedDate = formatDate(user.createdAt);
                
            return {
                id: user.id,
                name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
                email: user.email,
                role: user.role,
                status: user.status, // **🔑 ส่ง Status**
                registered: formattedDate, // <--- ใช้ค่าที่ Format แล้ว
                interviewsCount: interviewsCount, // **🔑 ส่ง Interviews Count**
                avgScore: avgScore, // **🔑 ส่ง Avg Score**
            };
        });

        res.status(200).json({
            users: users,
            totalPages: totalPages,
            currentPage: pageNumber,
            totalItems: count.length > 0 ? count.length : count,
        });

    } catch (error) {
        console.error("Error in getAllUsers:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET /api/admin/users/:id
exports.getUserDetails = async (req, res) => {
    try {
        const userId = req.params.id;
        const user = await User.findByPk(userId, {
            // **✅ ต้องเพิ่ม status ใน attributes เพื่อให้แสดงในหน้า Detail**
            attributes: { exclude: ['password'] }, 
            include: [{
                model: InterviewSession,
                as: 'interviewSessions',
                attributes: ['id', 'overallScore', 'createdAt', 'jobTitle'],
                required: false,
                where: { overallScore: { [Op.ne]: null } } 
            }]
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const sessions = user.interviewSessions;
        const interviewsCount = sessions.length;
        const avgScore = interviewsCount > 0 
            ? Math.round(sessions.reduce((sum, s) => sum + s.overallScore, 0) / interviewsCount) 
            : null;

        const interviews = sessions.map(s => ({
            date: formatDate(s.createdAt), // จัดรูปแบบวันที่สัมภาษณ์
            score: s.overallScore,
            position: s.jobTitle
        }));

        // ✅ แก้ไข: ใช้ formatDate ที่เพิ่มเข้ามา
        const registeredDate = formatDate(user.createdAt);
        const lastLoginDate = formatDate(user.updatedAt, true); // มีเวลา
        
        res.status(200).json({ 
            id: user.id,
            name: `${user.firstName} ${user.lastName}`.trim(),
            email: user.email,
            role: user.role,
            status: user.status || 'Active', // 🔑 ดึง status
            registered: registeredDate,      // <--- ใช้ค่าที่ Format แล้ว
            lastLogin: lastLoginDate,        // <--- ใช้ค่าที่ Format แล้ว
            interviewsCount: interviewsCount,
            avgScore: avgScore,
            interviews: interviews 
        });
    } catch (error) {
        console.error("Error in getUserDetails:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// POST /api/admin/users
exports.createUser = async (req, res) => {
    try {
        const { firstName, lastName, email, password, role, status } = req.body; // 🔑 รับ status มาด้วย
        
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'อีเมลนี้ถูกใช้แล้ว' });
        }
        const initialPassword = password || 'default12345'; 

        // 2. Hash รหัสผ่าน
        const hashedPassword = await bcrypt.hash(initialPassword, 12);

        const newUser = await User.create({
            firstName,
            lastName,
            email,
            password: hashedPassword,
            role: role || 'user', 
            status: status || 'Active', // 🔑 กำหนด status
        });

        res.status(201).json({ 
            message: 'สร้างผู้ใช้สำเร็จ', 
            user: { id: newUser.id, email: newUser.email, role: newUser.role, status: newUser.status } 
        });

    } catch (error) {
        console.error("Error in createUser:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// PUT /api/admin/users/:id
exports.updateUser = async (req, res) => {
    try {
        const userId = req.params.id;
        const { firstName, lastName, email, role, password, status} = req.body; 
        
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
        }
        
        if (email && email !== user.email) {
            const existingUser = await User.findOne({ where: { email, id: { [Op.ne]: userId } } });
            if (existingUser) {
                return res.status(400).json({ message: 'อีเมลนี้ถูกใช้โดยผู้ใช้คนอื่นแล้ว' });
            }
            user.email = email;
        }

        user.firstName = firstName !== undefined ? firstName : user.firstName;
        user.lastName = lastName !== undefined ? lastName : user.lastName;
        user.role = role !== undefined ? role : user.role;
        user.status = status !== undefined ? status : user.status; // 🔑 อัปเดต status
        if (password) {
            user.password = await bcrypt.hash(password, 12);
        }

        await user.save();
        res.status(200).json({ message: 'อัปเดตผู้ใช้สำเร็จ', user });

    } catch (error) {
        console.error("Error in updateUser:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
    try {
        const userId = req.params.id;

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
        }
        
        // ตรวจสอบเพื่อป้องกัน Admin ลบบัญชีตัวเอง
        if (user.role === 'admin' && req.user && user.id === req.user.id) {
             return res.status(403).json({ message: 'ไม่สามารถลบบัญชี Admin ที่กำลังใช้งานอยู่ได้' });
        }

        await user.destroy();
        res.status(200).json({ message: 'ลบผู้ใช้สำเร็จ' });

    } catch (error) {
        console.error("Error in deleteUser:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET /api/admin/users/export
exports.exportUsersCSV = async (req, res) => {
    try {
        const users = await User.findAll({
            where: { role: { [Op.ne]: 'admin' } },
            attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'createdAt', 'updatedAt', 'status'], // 🔑 เพิ่ม Status
            order: [['createdAt', 'DESC']]
        });

        const columns = {
            id: 'ID',
            firstName: 'ชื่อ',
            lastName: 'นามสกุล',
            email: 'อีเมล',
            role: 'บทบาท',
            status: 'สถานะ', // 🔑 เพิ่ม Status
            createdAt: 'วันที่ลงทะเบียน',
        };
        
        const data = users.map(u => ({
            id: u.id,
            firstName: u.firstName,
            lastName: u.lastName,
            email: u.email,
            role: u.role,
            status: u.status, // 🔑 เพิ่ม Status
            createdAt: u.createdAt ? u.createdAt.toISOString().split('T')[0] : '', // Format date to YYYY-MM-DD
        }));

        stringify(data, { header: true, columns: columns }, (err, output) => {
            if (err) {
                console.error("CSV Stringify Error:", err);
                return res.status(500).json({ message: "Error generating CSV" });
            }

            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="users_export.csv"');
            res.status(200).send(output);
        });

    } catch (error) {
        console.error("Error in exportUsersCSV:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};