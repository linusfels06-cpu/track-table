import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion } from 'framer-motion';

export default function MacroBreakdown({ meals, goal }) {
  const totalProtein = meals.reduce((sum, m) => sum + (m.protein || 0), 0);
  const totalCarbs = meals.reduce((sum, m) => sum + (m.carbs || 0), 0);
  const totalFat = meals.reduce((sum, m) => sum + (m.fat || 0), 0);

  const proteinTarget = goal?.protein_target || 150;
  const carbTarget = (goal?.daily_calorie_target || 2000) * 0.45 / 4; // 45% of calories from carbs
  const fatTarget = (goal?.daily_calorie_target || 2000) * 0.30 / 9; // 30% of calories from fat

  const macroData = [
    { name: 'Protein', actual: totalProtein, target: proteinTarget, color: 'bg-red-500', label: 'g' },
    { name: 'Carbs', actual: totalCarbs, target: carbTarget, color: 'bg-blue-500', label: 'g' },
    { name: 'Fat', actual: totalFat, target: fatTarget, color: 'bg-yellow-500', label: 'g' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.2 }}
    >
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Macronutrient Balance</h2>
        <div className="space-y-5">
          {macroData.map((macro, index) => (
            <motion.div 
              key={macro.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.3 + (index * 0.1) }}
            >
            <div className="flex justify-between items-center mb-3">
              <span className="font-semibold text-gray-900 text-base">{macro.name}</span>
              <div className="text-base">
                <span className="font-bold text-gray-900">{Math.round(macro.actual)}</span>
                <span className="text-gray-600">/{Math.round(macro.target)} {macro.label}</span>
              </div>
            </div>
            <Progress 
              value={Math.min((macro.actual / macro.target) * 100, 100)} 
              className="h-3"
            />
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}