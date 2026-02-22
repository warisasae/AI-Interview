'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class InterviewSession extends Model {
    static associate(models) {
      this.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user'
      });
      
      this.belongsTo(models.JobPosition, {
        foreignKey: 'positionId', 
        as: 'position' 
      });
    }
  }

  InterviewSession.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },

    // ⭐️⭐️⭐️ เพิ่ม 4 บรรทัดนี้เข้าไป ⭐️⭐️⭐️
    userId: {
      type: DataTypes.INTEGER, // หรือ DataTypes.UUID ขึ้นอยู่กับ Model User ของคุณ
      allowNull: false,
      references: {
        model: 'Users', // 'Users' คือชื่อตารางของ Model User
        key: 'id',
      },
    },
    positionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
          model: 'JobPositions', // (เช็คชื่อตาราง JobPositions ของคุณให้ถูกต้อง)
          key: 'id',
      },
},
    jobTitle: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    selectedQuestions: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    currentQuestionIndex: {
      type: DataTypes.INTEGER,
      defaultValue: -1,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('IN_PROGRESS', 'ANALYZING', 'COMPLETED', 'ERROR'),
      defaultValue: 'IN_PROGRESS',
      allowNull: false
    },
    history: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    summaryData: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    overallScore: { 
        type: DataTypes.FLOAT,
        allowNull: true,
    },
    overallStatus: { 
        type: DataTypes.ENUM('PASS', 'FAIL', 'INCOMPLETE'),
        defaultValue: 'INCOMPLETE',
        allowNull: false,
    },
  }, {
    sequelize,
    modelName: 'InterviewSession',
  });

  return InterviewSession;
};