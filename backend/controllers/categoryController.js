const { Category } = require('../models');

/**
 * GET /api/categories - ดึงรายการสายงานทั้งหมด
 */
const getAllCategories = async (req, res) => { // 💡 เปลี่ยนชื่อฟังก์ชันจาก getCategories เป็น getAllCategories
    try {
        const categories = await Category.findAll({
            // 💡 FIX: ลบ 'description' ออก เพราะคอลัมน์นี้ไม่มีอยู่ในตาราง Categories ในฐานข้อมูล
            attributes: ['id', 'name'], 
            order: [['name', 'ASC']]
        });
        res.status(200).json(categories);
    } catch (error) {
        console.error("Error fetching categories:", error);
        res.status(500).json({ message: "Failed to fetch categories.", error: error.message }); // เพิ่ม error.message
    }
};

// 💡 Export ฟังก์ชันด้วยชื่อที่ไฟล์ Route คาดหวัง
module.exports = { getAllCategories };
