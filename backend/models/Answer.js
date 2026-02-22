'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Answer extends Model {
        static associate(models) {
            // An Answer belongs to one InterviewSession
            this.belongsTo(models.InterviewSession, {
                foreignKey: 'sessionId'
            });
            
            // An Answer belongs to one Question
            this.belongsTo(models.Question, {
        foreignKey: 'questionId',
        as: 'Question' // 👈 ต้องมีอันนี้
    });

    this.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'User' // 👈 และต้องมีอันนี้
    });
        }
    }

    Answer.init({
        // 🎯 [เพิ่ม] Field userId (Foreign Key)
        userId: {
            type: DataTypes.INTEGER, // สมมติว่า User ID เป็น INTEGER
            allowNull: false,
        },
        
        // 🎯 [เพิ่ม] analysisId: ID อ้างอิงสำหรับ Single Question Analysis
        analysisId: { 
            type: DataTypes.UUID, 
            defaultValue: DataTypes.UUIDV4, 
            unique: true, // ควรเป็น Unique ID
            allowNull: true, // อนุญาตให้เป็น null หากเป็นคำตอบใน Session (ไม่ใช่ Single Answer)
        },
        
        answerText: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        mediaUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        overallScore: {
            type: DataTypes.FLOAT, // หรือ INTEGER ก็ได้ ถ้าคะแนนเป็น 0-100
            allowNull: true,
        },
        // 🎯 [เพิ่ม] analysisResult: เก็บผลลัพธ์ LLM (JSON)
        analysisResult: {
            type: DataTypes.JSON, 
            allowNull: true,
        },
        
        // Foreign keys 'sessionId' และ 'questionId' ถูกสร้างโดย Associations
    }, {
        sequelize,
        modelName: 'Answer',
    });

    return Answer;
};