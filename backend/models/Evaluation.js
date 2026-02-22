'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Evaluation extends Model {
    static associate(models) {
      // 1. An Evaluation belongs to one Answer (คำตอบเดี่ยว)
      this.belongsTo(models.Answer, {
        foreignKey: 'answerId',
         allowNull: true // สามารถเป็น null ได้ถ้าเป็น Group Session
      });
      
      // 2. ผูกกับ Session (สำหรับคำถามชุด 5 ข้อ)
      this.belongsTo(models.InterviewSession, { 
          foreignKey: 'sessionId',
          allowNull: true // สามารถเป็น null ได้ถ้าเป็นคำถามเดี่ยว
      });
      
      // 3. ผูกกับ Question
      this.belongsTo(models.Question, { foreignKey: 'questionId' });
      
      // 4. ผูกกับ User
      this.belongsTo(models.User, {
          foreignKey: 'userId', 
          as: 'User' 
      });
      
      // 5. An Evaluation can have many specific metrics
      this.hasMany(models.EvaluationMetric, {
        foreignKey: 'evaluationId',
        as: 'metrics'
      });
    }
  }

  Evaluation.init({
    // 'id' is created automatically
    overallScore: { // คะแนนรวม
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    aiFeedbackSummary: { // สรุป Feedback จาก AI
      type: DataTypes.TEXT,
      allowNull: true,
    },
    
    // ⭐️ [FIXED] เพิ่ม Field Foreign Keys ที่ขาดหายไป ⭐️
    answerId: {
        type: DataTypes.INTEGER,
        allowNull: true, // อนุญาตให้เป็น null ถ้าใช้ sessionId แทน (Group)
    },
    sessionId: {
        type: DataTypes.UUID,
        allowNull: true, // อนุญาตให้เป็น null ถ้าใช้ answerId แทน (Single)
    },
    questionId: {
        type: DataTypes.INTEGER,
        allowNull: false, // คำถามทุกคำตอบต้องผูกกับคำถาม
    },
    userId: { 
        type: DataTypes.INTEGER,
        allowNull: false, // ทุกการประเมินต้องรู้ว่า User คนไหน
    },
    // ⭐️ [END FIXED] ⭐️
    
  }, {
    sequelize,
    modelName: 'Evaluation',
  });

  return Evaluation;
};