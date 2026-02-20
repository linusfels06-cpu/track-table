import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Utensils, Flame, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DailyBalance({ meals, workouts, dailyTarget }) {
  const totalMealCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalBurnedCalories = workouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
  const netCalories = totalMealCalories - totalBurnedCalories;
  const remaining = dailyTarget - netCalories;
  const percentUsed = Math.min((netCalories / dailyTarget) * 100, 100);

  const getBalanceStatus = () => {
    if (remaining > 500) return { text: "Under Target", color: "text-blue-600", bg: "bg-blue-50" };
    if (remaining > 0) return { text: "On Track", color: "text-green-600", bg: "bg-green-50" };
    if (remaining > -500) return { text: "Slight Surplus", color: "text-orange-600", bg: "bg-orange-50" };
    return { text: "Needs Offset", color: "text-red-600", bg: "bg-red-50" };
  };

  const status = getBalanceStatus();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Today's Balance</h2>
        <div className="space-y-6">
        {/* Calorie Summary */}
        <div className="space-y-2">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-amber-600" />
              <span className="font-medium">Meals</span>
            </div>
            <span className="text-lg font-bold">{totalMealCalories} cal</span>
          </div>
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-red-600" />
              <span className="font-medium">Burned</span>
            </div>
            <span className="text-lg font-bold">{totalBurnedCalories} cal</span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold">Daily Target: {dailyTarget} cal</span>
              <span className={`text-sm font-bold ${status.color}`}>{status.text}</span>
            </div>
            <Progress value={percentUsed} className="h-3" />
            <div className="flex justify-between text-xs text-gray-600">
              <span>{netCalories} consumed</span>
              <span>{remaining > 0 ? `${remaining} remaining` : `${Math.abs(remaining)} over`}</span>
            </div>
          </div>
        </div>

        {/* Net Calories Card */}
        <div className={`p-5 rounded-xl ${status.bg} border-2 border-gray-200 shadow-sm`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium mb-1">Net Calories</p>
              <p className="text-4xl font-bold">{netCalories}</p>
            </div>
            <TrendingUp className={`w-10 h-10 ${status.color}`} />
          </div>
        </div>
      </div>
    </div>
    </motion.div>
  );
}