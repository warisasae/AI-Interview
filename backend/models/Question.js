'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Question extends Model {
    static associate(models) {
      // 1. (แก้ไข) คำถามอยู่ใ
      this.belongsTo(models.JobPosition, {
        foreignKey: 'positionId',
        as: 'JobPosition' // ⭐️ [เพิ่ม] กำหนด Alias ให้ชัดเจน
      });
      
      // 2. (ถูกต้องแล้ว) คำถามถูกสร้างโดย User
      this.belongsTo(models.User, {
        foreignKey: 'createdBy',
        as: 'Creator' 
      });
this.hasMany(models.Answer, {
                foreignKey: 'questionId',
                as: 'Answers'
            });
    }
  }

 Question.init({
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    type: { // ประเภทของคำถาม (Technical, Behavioral, etc.)
      type: DataTypes.STRING,
      allowNull: false,
    },
    // ❌ [ลบออก] ฟิลด์ topic ถูกนำออก
    exampleAnswerShort: { 
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // ตัวอย่างคำตอบแบบยาว (STAR Method)
    exampleAnswerLong: { 
      type: DataTypes.TEXT,
      allowNull: true,
    },
   createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true, // 👈 ตั้งเป็น true ถ้าบางคำถามอาจไม่มีผู้สร้าง (หรือ false ถ้าบังคับ)
      references: {
        model: 'Users', // 👈 ชื่อตาราง Users
        key: 'id'
      }
    }
    // 'positionId' จะถูกสร้างอัตโนมัติจาก associate
  }, {
    sequelize,
    modelName: 'Question',
  });

  return Question;
};