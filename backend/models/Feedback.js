// models/Feedback.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Feedback extends Model {
    static associate(models) {
      // Feedback belongs to one User (ผู้ให้ Feedback)
      this.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'User' // 💡 ต้องใช้ alias 'User' ให้ตรงกับที่ feedbackController.js ต้องการ
      });
    }
  }

  Feedback.init({
    // id ถูกสร้างอัตโนมัติ
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    message: { // ข้อความ Feedback/Bug Report
      type: DataTypes.TEXT,
      allowNull: false,
    },
    type: { // ประเภท: 'Bug', 'Suggestion', 'Other'
      type: DataTypes.STRING,
      allowNull: false,
    },
    status: { // สถานะ: 'Pending', 'Resolved'
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Pending',
    },
    handledBy: { // ผู้ที่จัดการ Feedback นี้ (email ของ Admin)
      type: DataTypes.STRING,
      allowNull: true,
    },
  }, {
    sequelize,
    modelName: 'Feedback',
  });

  return Feedback;
};