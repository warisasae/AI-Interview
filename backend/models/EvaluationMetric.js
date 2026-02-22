'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class EvaluationMetric extends Model {
    static associate(models) {
      // This metric belongs to one main Evaluation
      this.belongsTo(models.Evaluation, {
        foreignKey: 'evaluationId'
      });
    }
  }

  EvaluationMetric.init({
    // 'id' is created automatically
    metricName: { // Renamed to camelCase
      type: DataTypes.STRING,
      allowNull: false,
    },
    metricScore: { // Renamed to camelCase
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    metricDetailFeedback: { // Renamed to camelCase
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Foreign key 'evaluationId' will be created by the association
  }, {
    sequelize,
    modelName: 'EvaluationMetric',
  });

  return EvaluationMetric;
};