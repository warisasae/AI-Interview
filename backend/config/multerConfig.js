const multer = require('multer');
const path = require('path');

// 1. กำหนดตำแหน่งจัดเก็บไฟล์ (Storage Engine)
const storage = multer.diskStorage({
    // กำหนดโฟลเดอร์ที่จะใช้เก็บไฟล์
    destination: function (req, file, cb) {
        // 'cb' ย่อมาจาก callback
        cb(null, 'uploads/'); // 💡 หมายเหตุ: คุณต้องสร้างโฟลเดอร์ 'uploads' ใน root ของโปรเจกต์เอง
    },
    // กำหนดชื่อไฟล์ใหม่ เพื่อป้องกันชื่อซ้ำกัน
    filename: function (req, file, cb) {
        // สร้างชื่อไฟล์ที่ไม่ซ้ำกันโดยใช้ timestamp + ชื่อไฟล์เดิม
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// 2. สร้างฟังก์ชันสำหรับกรองไฟล์ (File Filter)
const fileFilter = (req, file, cb) => {
    // ตรวจสอบว่าเป็นไฟล์รูปภาพประเภทที่อนุญาตหรือไม่
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png' || file.mimetype === 'image/gif') {
        // อนุญาตให้อัปโหลด
        cb(null, true);
    } else {
        // ไม่อนุญาต
        cb(new Error('รองรับเฉพาะไฟล์รูปภาพ (JPEG, PNG, GIF) เท่านั้น!'), false);
    }
};

// 3. สร้าง Middleware ของ Multer
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 1024 * 1024 * 5 // จำกัดขนาดไฟล์ไม่เกิน 5MB
    },
    fileFilter: fileFilter
});

module.exports = upload;