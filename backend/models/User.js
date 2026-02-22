'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // 1. (ของเดิม) User has many InterviewSession
      this.hasMany(models.InterviewSession, {
        foreignKey: 'userId',
        as: 'interviewSessions'
      });
      
      // 2. (ของเดิม) User (Creator) has many JobPosition
      this.hasMany(models.JobPosition, {
        foreignKey: 'createdBy',
        as: 'CreatedPositions' 
      });
      
      // 3. ⭐️ [เพิ่มส่วนนี้] User (Creator) 1 คน สร้างได้หลาย Question
      // นี่คือส่วนที่แก้ Error 'Question is not associated to User!'
      this.hasMany(models.Question, {
        foreignKey: 'createdBy',
        as: 'Creator' // ❗️ 'as' นี้ต้องตรงกับใน Question.js
      });
      this.hasMany(models.Feedback, {
        foreignKey: 'userId',
        as: 'Feedbacks'
      });
    }
  }

  User.init({
    // ⭐️ ฟิลด์ที่แก้ไข: เปลี่ยนจาก name เป็น firstName และ lastName ⭐️
    firstName: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    lastName: {
        type: DataTypes.STRING,
        allowNull: true, // นามสกุลอาจไม่มีก็ได้
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    profilePictureUrl: { // ⭐️ ฟิลด์ที่แก้ไข: เปลี่ยนชื่อฟิลด์ให้ตรงกัน
      type: DataTypes.STRING,
      allowNull: true,
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    role: {
      type: DataTypes.ENUM('user', 'admin'),
      defaultValue: 'user',
      allowNull: false,
    },
    // ⭐️ เพิ่ม: ฟิลด์สถานะ (Status) เพื่อให้ตรงกับ Frontend ⭐️
    status: {
      type: DataTypes.ENUM('Active', 'Suspended'),
      defaultValue: 'Active',
      allowNull: false,
    },
    // ... ฟิลด์อื่นๆ เหมือนเดิม
    interviewCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
    passwordResetToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    passwordResetExpires: {
      type: DataTypes.DATE,
      allowNull: true,
    }
  }, {
    sequelize,
    modelName: 'User',
    
    // 💡💡💡 นี่คือส่วนสำคัญที่เพิ่มเข้ามา 💡💡💡
    // สร้าง Virtual Field ชื่อ 'fullName'
    getterMethods: {
      fullName() {
        // เอานามสกุลมาต่อ (ถ้ามี)
        return (this.firstName || '') + ' ' + (this.lastName || '');
      }
    }
  });

  return User;
};