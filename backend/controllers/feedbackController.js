'use strict';
// 🎯 [FIXED] ใช้ Model Feedback ที่ถูกต้อง (ไม่ใช่ Evaluation)
const { Feedback, User, sequelize } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const { Parser } = require('json2csv'); // ต้องมีการติดตั้ง package json2csv ด้วย

const formatFeedbackRecord = (feedback) => {
    // 1. ดึงข้อความเต็ม
    const fullMessage = feedback.message || '';
    
    // 2. 🔑 [แก้ไข] ใช้ Regex ดึงค่า Rating
    // มองหารูปแบบ "Rating: X" โดยที่ X คือตัวเลขใดๆ
    const ratingMatch = fullMessage.match(/Rating:\s*(\d+)/);
    const ratingValue = ratingMatch ? parseInt(ratingMatch[1], 10) : 0; 
    
    // 3. ดึงข้อความ Feedback ที่แท้จริง (ตัดส่วนหัวออก)
    const messageBodyMatch = fullMessage.match(/Message:\n([\s\S]*)/);
    const actualMessage = messageBodyMatch ? messageBodyMatch[1].trim() : fullMessage;

    return {
        id: feedback.id,
        user: feedback.User ? `${feedback.User.firstName} ${feedback.User.lastName}` : 'N/A',
        email: feedback.User ? feedback.User.email : 'N/A',
        // 4. 🔑 [เพิ่ม] ส่งค่า Rating ที่เป็นตัวเลขไป Frontend
        rating: ratingValue, 
        message: actualMessage?.length > 100 ? actualMessage.substring(0, 100) + '...' : actualMessage,
        fullMessage: actualMessage,
        type: feedback.type,
        status: feedback.status,
        date: feedback.createdAt,
        handledBy: feedback.handledBy,
    };
};
// ====================================================================
// 💡 [NEW] User-Facing Controller (Submit Feedback)
// ====================================================================

/**
 * [User] POST /api/feedback - บันทึก Feedback ใหม่จากผู้ใช้
 */
exports.submitFeedback = async (req, res) => {
    try {
        const { rating, category, feedbackMessage, fileUrl } = req.body;
        
        // 🚨 สมมติว่า req.user.id มาจาก Authentication Middleware
        const userId = req.user?.id; 

        if (!userId) {
            return res.status(401).json({ message: "Authentication required to submit feedback." });
        }

        if (!category || !feedbackMessage) {
            return res.status(400).json({ message: "Category and feedback message are required." });
        }
        
        // แปลง category จาก Form ให้เข้ากับ Type ใน Model (Bug/Suggestion/Other)
   let type;
if (category.includes('บั๊ก') || category.includes('Bug Report')) { 
    type = 'Bug';
} else if (
    category.includes('คุณสมบัติใหม่') || 
    category.includes('Feature Request') ||
    category.includes('UI/UX') ||             // 🔑 [แก้ไข] จัด UI/UX เป็น Suggestion
    category.includes('ประสิทธิภาพ') ||        // 🔑 [แก้ไข] จัด Performance เป็น Suggestion
    category.includes('Performance') 
) { 
    type = 'Suggestion';
} else {
    // เหลือแค่ 'อื่น ๆ (Other)' และ Category ที่หาคำหลักไม่เจอ 
    type = 'Other';
}

        // 💡 รวม rating และ fileUrl เข้าไปใน message เพื่อความเรียบง่าย (หรือจะเพิ่ม Field ใน Model ก็ได้)
        const fullMessage = `Rating: ${rating || 'N/A'}\nType: ${category}\nScreenshot: ${fileUrl || 'N/A'}\n\nMessage:\n${feedbackMessage}`;

        const newFeedback = await Feedback.create({
            userId: userId,
            message: fullMessage,
            type: type,
            status: 'Pending',
        });

       res.status(201).json({ message: "Feedback submitted successfully.", feedback: newFeedback });
    } catch (error) {
        console.error("Error in submitFeedback:", error);
        // ⭐️ ต้องมั่นใจว่ามีการส่ง 500 กลับไปพร้อม JSON Body
        res.status(500).json({ message: "Failed to submit feedback." });
    }
};


// ====================================================================
// Admin-Facing Controllers (Provided by User)
// ====================================================================

/**
 * [Admin] GET /api/admin/feedback - ดึงข้อมูลสำหรับตารางหลัก
 */
exports.getFeedbacks = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            sortBy = 'date_desc',
            statusFilter = 'All',
            typeFilter = 'All',
            search = ''
        } = req.query;

        const limit = parseInt(pageSize, 10);
        const offset = (page - 1) * limit;

        const whereClause = {};
        if (statusFilter !== 'All') {
            whereClause.status = { [Op.iLike]: statusFilter };
        }
        if (typeFilter !== 'All') {
            whereClause.type = typeFilter;
        }

        // 🔑 [FIX] ปรับปรุงเงื่อนไขการค้นหา (Search Logic) ให้ค้นหาทั้ง Message, Name, และ Email
        if (search) {
            const searchCondition = { 
                [Op.iLike]: `%${search}%` 
            };
            
            whereClause[Op.or] = [
                // ค้นหาจาก Message ในตาราง Feedback
                { message: searchCondition },
                // ค้นหาจาก User's First Name, Last Name, หรือ Email ในตาราง User
                // ต้องใช้ $Model.field$ notation สำหรับการค้นหาในตารางที่ถูก Include
                // Note: การใช้ Op.iLike อาจต้องใช้ PostgesSQL เท่านั้น ถ้าใช้ MySQL ควรเปลี่ยนเป็น Op.like
                { '$User.firstName$': searchCondition },
                { '$User.lastName$': searchCondition },
                { '$User.email$': searchCondition },
            ];
        }
        
        const orderOptions = [];
        switch (sortBy) {
            case "date_asc": orderOptions.push(['createdAt', 'ASC']); break;
            case "date_desc": default: orderOptions.push(['createdAt', 'DESC']); break;
        }

        // 🎯 [FIXED] ใช้ Feedback.findAndCountAll
        const { count, rows: feedbacks } = await Feedback.findAndCountAll({
            where: whereClause,
            include: [{
                model: User,
                as: 'User', 
                attributes: ['firstName', 'lastName', 'email'],
                // 🔑 [FIX] ต้องตั้ง required: true เมื่อมีการค้นหาแบบ Join เพื่อใช้ User data ในเงื่อนไข WHERE (Op.or)
                required: !!search 
            }],
            order: orderOptions,
            limit: limit,
            offset: offset,
        });

        const totalPages = Math.max(1, Math.ceil(count / limit));
        
        // 💡 [FIXED] ใช้ Helper Function
        const formattedFeedbacks = feedbacks.map(formatFeedbackRecord);
        
        res.status(200).json({ feedbacks: formattedFeedbacks, totalPages: totalPages, totalCount: count });
    } catch (error) {
        console.error("Error in getFeedbacks:", error);
        res.status(500).json({ message: "Failed to fetch feedback records." });
    }
};

/**
 * [Admin] GET /api/admin/feedback/summary - ดึงข้อมูลสรุปและ Charts
 */
exports.getFeedbackSummary = async (req, res) => {
    try {
        // 1. Calculate Summary Cards
        // 🎯 [FIXED] ใช้ Feedback.count
        const total = await Feedback.count();
        const pending = await Feedback.count({ where: { status: 'Pending' } });
        const resolved = await Feedback.count({ where: { status: 'Resolved' } });
        const bugs = await Feedback.count({ where: { type: 'Bug' } });
        const suggestions = await Feedback.count({ where: { type: 'Suggestion' } });

        // 2. Type Distribution Chart (Pie Chart)
        // 🎯 [FIXED] ใช้ Feedback.findAll
        const typeDistributionRaw = await Feedback.findAll({
            attributes: [
                'type',
                [fn('COUNT', col('id')), 'count']
            ],
            group: ['type'],
        });
        const typeDistribution = typeDistributionRaw.map(r => ({
            name: r.type,
            value: parseInt(r.get('count'), 10)
        }));

        // 3. Trend Data (Last 30 Days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        // 🎯 [FIXED] ใช้ Feedback.findAll
        const trendDataRaw = await Feedback.findAll({
            attributes: [
                [fn('DATE_TRUNC', 'day', col('createdAt')), 'rawDate'],
                [fn('COUNT', col('id')), 'count']
            ],
            where: { createdAt: { [Op.gte]: thirtyDaysAgo } },
            group: ['rawDate'],
            order: [[literal('"rawDate"'), 'ASC']],
        });
        
        const trendData = trendDataRaw.map(r => ({
            date: new Date(r.get('rawDate')).toISOString().split('T')[0],
            count: parseInt(r.get('count'), 10)
        }));

        res.status(200).json({ 
            total, 
            pending, 
            resolved, 
            bugs, 
            suggestions, 
            typeDistribution, 
            trendData 
        });
    } catch (error) {
        console.error("Error in getFeedbackSummary:", error);
        res.status(500).json({ message: "Failed to fetch feedback summary." });
    }
};

/**
 * [Admin] PUT /api/admin/feedback/:id - อัปเดตสถานะ Feedback
 */
exports.updateFeedbackStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, handledBy } = req.body;

        if (!status) {
            return res.status(400).json({ message: "Status is required." });
        }
        
        // 🎯 [FIXED] ใช้ Feedback.findByPk
        const feedback = await Feedback.findByPk(id);
        if (!feedback) {
            return res.status(404).json({ message: "Feedback record not found." });
        }
        
        await feedback.update({
            status: status,
            // 🚨 สมมติว่า req.user.email มาจาก Admin Authentication Middleware
            handledBy: handledBy || req.user.email 
        });
        
        res.status(200).json({ message: "Feedback status updated.", feedback });
    } catch (error) {
        console.error("Error in updateFeedbackStatus:", error);
        res.status(500).json({ message: "Failed to update feedback status." });
    }
};

/**
 * [Admin] DELETE /api/admin/feedback/:id - ลบรายการ Feedback
 */
exports.deleteFeedback = async (req, res) => {
    try {
        const { id } = req.params;
        // 🎯 [FIXED] ใช้ Feedback.destroy
        const deletedCount = await Feedback.destroy({ where: { id: id } });

        if (deletedCount === 0) {
            return res.status(404).json({ message: "Feedback record not found." });
        }
        
        res.status(200).json({ message: "Feedback deleted." });
    } catch (error) {
        console.error("Error in deleteFeedback:", error);
        res.status(500).json({ message: "Failed to delete feedback." });
    }
};

/**
 * [Admin] GET /api/admin/feedback/export - Export CSV
 */
exports.exportFeedbackCSV = async (req, res) => {
    try {
        // 🎯 [FIXED] ใช้ Feedback.findAll
        const allFeedbacks = await Feedback.findAll({
            include: [{
                model: User,
                as: 'User',
                attributes: ['firstName', 'lastName', 'email'],
                required: false
            }]
        });

        const csvData = allFeedbacks.map(f => ({
            ID: f.id,
            User_Name: f.User ? f.User.firstName + ' ' + f.User.lastName : 'N/A',
            User_Email: f.User ? f.User.email : 'N/A',
            Type: f.type,
            Status: f.status,
            Message: f.message?.replace(/(\r\n|\n|\r)/gm, " ").replace(/,/g, ";"), // Clean for CSV
            Handled_By: f.handledBy || 'N/A',
            Date: f.createdAt.toISOString(),
        }));
        
        const json2csvParser = new Parser();
        const csv = json2csvParser.parse(csvData);

        res.header('Content-Type', 'text/csv');
        res.attachment('feedback_export.csv');
        res.send(csv);
    } catch (error) {
        console.error("Error in exportFeedbackCSV:", error);
        res.status(500).json({ message: "Failed to export CSV." });
    }
};

// 💡 Export ทุกฟังก์ชันที่เกี่ยวข้อง
module.exports = {
    submitFeedback: exports.submitFeedback,
    getFeedbacks: exports.getFeedbacks,
    getFeedbackSummary: exports.getFeedbackSummary,
    updateFeedbackStatus: exports.updateFeedbackStatus,
    deleteFeedback: exports.deleteFeedback,
    exportFeedbackCSV: exports.exportFeedbackCSV
};
