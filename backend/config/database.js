// backend/config/database.js

const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

// 💡 โหลดตัวแปรสภาพแวดล้อม (Environment Variables) จากไฟล์ .env
dotenv.config();

// สร้าง instance ของ Sequelize โดยดึงข้อมูลการเชื่อมต่อจาก process.env
const sequelize = new Sequelize(
    process.env.DB_NAME,       // ชื่อฐานข้อมูล (เช่น: myinterviewdb)
    process.env.DB_USER,       // ชื่อผู้ใช้ (เช่น: postgres)
    process.env.DB_PASS,       // รหัสผ่าน
    {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: 'postgres',     // 💡 ใช้ PostgreSQL
        logging: false,          // ไม่แสดง Log SQL ใน Console
        pool: {
            max: 5,              // จำนวน Connection สูงสุด
            min: 0,              // จำนวน Connection ขั้นต่ำ
            acquire: 30000,
            idle: 10000
        }
    }
);

// ทดสอบการเชื่อมต่อ
(async () => {
    try {
        await sequelize.authenticate();
        console.log('PostgreSQL connection has been established successfully.');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
})();

module.exports = sequelize;