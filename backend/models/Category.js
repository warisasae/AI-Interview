'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      // ⭐️ Category มีได้หลาย JobPosition (One-to-Many)
      this.hasMany(models.JobPosition, {
          foreignKey: 'categoryId',
          as: 'jobPositions'
      });
    }
  }

  Category.init({
    // 'id' is created automatically
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    // ✅ เพิ่มคอลัมน์ description (ถ้าคุณได้รัน Migration แล้ว)
    description: { 
        type: DataTypes.TEXT, 
        allowNull: true // อนุญาตให้เป็นค่าว่าง
    }
  }, {
    sequelize,
    modelName: 'Category',
  });

  return Category;
};