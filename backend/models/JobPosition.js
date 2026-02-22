'use strict';
const { Model, DataTypes } = require('sequelize'); // DataTypes ถูกเรียกใช้

module.exports = (sequelize) => { // ไม่จำเป็นต้องส่ง DataTypes เข้ามาอีก
  class JobPosition extends Model {
    static associate(models) {
      // ... (ส่วน associate ของคุณถูกต้องแล้ว ไม่ต้องแก้) ...
      // 1. JobPosition belongs to Category 
      this.belongsTo(models.Category, {
          foreignKey: 'categoryId',
          as: 'category' 
      });
      // 2. JobPosition has many InterviewSession
      this.hasMany(models.InterviewSession, {
          foreignKey: 'positionId', 
          as: 'interviewSessions'
      });
      // 3. JobPosition มีได้หลาย Question
      this.hasMany(models.Question, {
          foreignKey: 'positionId',
          as: 'Questions' 
      });
      // 4. JobPosition เป็นของ User (ผู้สร้าง)
      this.belongsTo(models.User, {
          foreignKey: 'createdBy', 
          as: 'Creator' 
      });
    }
  }

  JobPosition.init({
    // 'id' is created automatically
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT, 
      allowNull: true,
    },
    skills: {
      // ✅ แนะนำ: เปลี่ยนเป็น JSON/JSONB 
      // Controller ไม่ต้อง JSON.parse/stringify เอง
      type: DataTypes.JSON, 
      allowNull: true,
      comment: 'Array of skill objects for charts. e.g. [{"name": "SEO", "level": 4}]'
    },
    recommendedSkills: {
      // ✅ เพิ่ม Field นี้ (สำหรับ "Recommended skills")
      type: DataTypes.JSON, // หรือ JSONB
      allowNull: true,
      comment: 'Array of strings. e.g. ["Google Analytics", "Content Marketing"]'
    },
    careerPath: {
      // ✅ เพิ่ม Field นี้ (สำหรับ "Career Path")
      type: DataTypes.JSON, // หรือ JSONB
      allowNull: true,
      comment: 'Array of strings. e.g. ["Specialist", "Manager", "Senior Manager"]'
    },
    salaryRange: {
      // ✅ เพิ่ม Field นี้ (สำหรับ "Salary Range")
      type: DataTypes.STRING, 
      allowNull: true,
      comment: 'Simple string. e.g. "45,000 - 70,000 THB"'
    },
    
    // --- ⭐️ สิ้นสุดส่วนแก้ไข ⭐️ ---

    createdBy: {
        type: DataTypes.INTEGER, 
        allowNull: true,
    },
    // Foreign key 'categoryId' will be created by the association
  }, {
    sequelize,
    modelName: 'JobPosition',
    timestamps: true 
  });

  return JobPosition;
};