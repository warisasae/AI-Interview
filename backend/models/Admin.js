'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Admin extends Model {
    static associate(models) {
      // Define associations here if any
    }
  }

  Admin.init({
    // 'id' is created automatically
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
    adminRole: { // Renamed to camelCase
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'ContentManager',
    },
  }, {
    sequelize,
    modelName: 'Admin',
  });

  return Admin;
};