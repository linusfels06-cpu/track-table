import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Clock, Flame, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CompensationEngine({ meals, workouts, dailyTarget }) {
  const [selectedMeal, setSelectedMeal] = useState(null);

  const totalMealCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalBurnedCalories = workouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
  const surplus = Math.max(0, (totalMealCalories - totalBurnedCalories) - dailyTarget);

  const workoutOptions = useMemo(() => {
    if (surplus === 0) return [];

    const options = [
      { type: 'brisk_walk', name: '🚶 Brisk Walk', caloriesPerMin: 4.5, minDuration: 20, maxDuration: 60 },
      { type: 'jog', name: '🏃 Light Jog', caloriesPerMin: 8, minDuration: 15, maxDuration: 45 },
      { type: 'cycling', name: '🚴 Moderate Cycling', caloriesPerMin: 7, minDuration: 20, maxDuration: 60 },
      { type: 'swimming', name: '🏊 Swimming', caloriesPerMin: 9, minDuration: 15, maxDuration: 45 },
      { type: 'hiit', name: '⚡ HIIT Workout', caloriesPerMin: 12, minDuration: 15, maxDuration: 30 },
      { type: 'strength', name: '💪 Strength Training', caloriesPerMin: 6, minDuration: 30, maxDuration: 60 },
    ];

    return options.map(opt => ({
      ...opt,
      recommendedDuration: Math.ceil(surplus / opt.caloriesPerMin),
    })).filter(opt => opt.recommendedDuration >= opt.minDuration && opt.recommendedDuration <= opt.maxDuration)
      .slice(0, 4); // Top 4 recommendations
  }, [surplus]);

  if (surplus === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="bg-gradient-to-r from-green-50 to-emerald-100 rounded-xl shadow-md p-8 text-center border-2 border-green-200">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-green-900 mb-2">Perfect Balance!</h3>
          <p className="text-base text-green-700">You're right on target for today.</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-600" />
            Bite-to-Burn
          </h2>
          <span className="text-base font-bold text-orange-700 bg-orange-100 px-4 py-2 rounded-xl border border-orange-200">
            +{surplus} cal surplus
          </span>
        </div>
        <div className="space-y-4">
        <p className="text-base text-gray-700 mb-5 font-medium">
          Here's what would balance your meals today:
        </p>
        <div className="space-y-3">
          {workoutOptions.length === 0 ? (
            <div className="p-4 bg-orange-50 border-2 border-orange-200 rounded-xl">
              <p className="text-sm text-orange-800 font-medium">
                Your surplus of <strong>{surplus} cal</strong> is too large to compensate in a single standard session.
                Consider splitting activity across multiple shorter workouts, or plan to reduce intake tomorrow.
              </p>
            </div>
          ) : workoutOptions.map((workout, index) => (
            <motion.div
              key={workout.type}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-gray-900 text-base">{workout.name}</span>
                <span className="text-sm bg-amber-100 text-amber-800 px-3 py-1.5 rounded-lg font-bold border border-amber-200">
                  ~{Math.ceil(workout.recommendedDuration * workout.caloriesPerMin)} cal
                </span>
              </div>
              <div className="flex items-center gap-5 text-sm text-gray-700">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>{workout.recommendedDuration} min</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  <span>{workout.caloriesPerMin} cal/min</span>
                </div>
              </div>
              </motion.div>
          ))}
              </div>
        <p className="text-sm text-gray-600 italic mt-5 bg-gray-50 p-3 rounded-lg">
          💡 Choose any workout that fits your schedule. No pressure—this is just a guide!
        </p>
      </div>
      </div>
      </motion.div>
      );
      }