import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Utensils, Flame, Target, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

import DailyBalance from '../components/dashboard/DailyBalance';
import CompensationEngine from '../components/dashboard/CompensationEngine';
import MacroBreakdown from '../components/dashboard/MacroBreakdown';
import RestaurantMealForm from '../components/forms/RestaurantMealForm';
import HomemadeMealForm from '../components/forms/HomemadeMealForm';
import WorkoutForm from '../components/forms/WorkoutForm';
import MealSubstitute from '../components/dashboard/MealSubstitute';

export default function Dashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showMealForm, setShowMealForm] = useState(false);
  const [mealFormType, setMealFormType] = useState(null); // 'restaurant' or 'homemade'
  const [showWorkoutForm, setShowWorkoutForm] = useState(false);
  const [substituteMeal, setSubstituteMeal] = useState(null);
  const today = new Date().toISOString().split('T')[0];

  const queryClient = useQueryClient();

  // Fetch data
  const { data: meals = [] } = useQuery({
    queryKey: ['meals', today],
    queryFn: () => base44.entities.Meal.filter({ date: today }),
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts', today],
    queryFn: () => base44.entities.WorkoutLog.filter({ date: today }),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.HealthGoal.filter({ is_active: true }),
  });

  const { data: weeklyWorkoutPlans = [] } = useQuery({
    queryKey: ['weekly-workout-plans', today],
    queryFn: async () => {
      const weekStart = new Date(today);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const weekStartStr = weekStart.toISOString().split('T')[0];
      return base44.entities.WeeklyWorkoutPlan.filter({ week_start_date: weekStartStr });
    },
  });

  const activeGoal = goals[0];
  const dailyTarget = activeGoal?.daily_calorie_target || 2000;
  const currentWorkoutPlan = weeklyWorkoutPlans[0];

  // Mutations
  const addMealMutation = useMutation({
    mutationFn: (mealData) => base44.entities.Meal.create(mealData),
    onSuccess: async (newMeal) => {
      queryClient.invalidateQueries({ queryKey: ['meals', today] });
      setShowMealForm(false);
      
      // Adapt workout plan based on extra meal
      if (currentWorkoutPlan && activeGoal) {
        await adaptWorkoutPlanForMeal(newMeal);
      }
    },
  });

  const addWorkoutMutation = useMutation({
    mutationFn: (workoutData) => base44.entities.WorkoutLog.create(workoutData),
    onSuccess: async (newWorkout) => {
      queryClient.invalidateQueries({ queryKey: ['workouts', today] });
      setShowWorkoutForm(false);
      
      // Adapt meal plan based on extra workout
      if (activeGoal) {
        await adaptPlanForWorkout(newWorkout);
      }
    },
  });

  const updateWorkoutPlanMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.WeeklyWorkoutPlan.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weekly-workout-plans'] });
    },
  });

  const updateMealMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Meal.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals', today] });
      setSubstituteMeal(null);
    },
  });

  const adaptWorkoutPlanForMeal = async (newMeal) => {
    if (!currentWorkoutPlan) return;

    const dayOfWeek = new Date(today).getDay();
    const extraCalories = newMeal.calories || 0;
    
    // Find today's workout or create adjustment
    const updatedWorkouts = (currentWorkoutPlan.daily_workouts || []).map(w => {
      if (w.day_index === dayOfWeek) {
        const newCaloriesToBurn = (w.calories_to_burn || 0) + extraCalories;
        // Add extra calories to burn to today's workout
        return {
          ...w,
          calories_to_burn: newCaloriesToBurn,
          duration_minutes: Math.ceil(newCaloriesToBurn / 8), // ~8 cal/min average
          name: (w.duration_minutes || 0) === 0 ? 'Compensatory Workout' : w.name
        };
      }
      return w;
    });

    updateWorkoutPlanMutation.mutate({
      id: currentWorkoutPlan.id,
      data: { ...currentWorkoutPlan, daily_workouts: updatedWorkouts }
    });
  };

  const adaptPlanForWorkout = async (newWorkout) => {
    const extraBurn = newWorkout.calories_burned || 0;
    if (extraBurn > 0) {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      toast({
        title: 'Extra calorie budget unlocked!',
        description: `You burned ${extraBurn} cal. You can eat up to ${extraBurn} more calories today and stay on track.`,
      });
    }
  };

  const handleAddMeal = (mealData) => {
    addMealMutation.mutate(mealData);
  };

  const handleAddWorkout = (workoutData) => {
    addWorkoutMutation.mutate(workoutData);
  };

  const handleSubstituteMeal = (updatedMeal) => {
    updateMealMutation.mutate({ id: updatedMeal.id, data: updatedMeal });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard</h1>
            <p className="text-gray-600">Smart meals. Smart workouts. Perfect balance.</p>
          </div>
          {!activeGoal && (
            <Button onClick={() => navigate('/Home')} className="bg-blue-600 hover:bg-blue-700">Set Your Goal</Button>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            onClick={() => {
              setShowMealForm(true);
              setMealFormType('restaurant');
            }}
            className="bg-amber-600 hover:bg-amber-700 h-14 text-base font-semibold shadow-md"
          >
            <Plus className="w-5 h-5 mr-2" />
            Log Restaurant Meal
          </Button>
          <Button
            onClick={() => {
              setShowMealForm(true);
              setMealFormType('homemade');
            }}
            className="bg-green-600 hover:bg-green-700 h-14 text-base font-semibold shadow-md"
          >
            <Plus className="w-5 h-5 mr-2" />
            Log Homemade/Snack
          </Button>
          <Button
            onClick={() => setShowWorkoutForm(true)}
            className="bg-red-600 hover:bg-red-700 h-14 text-base font-semibold shadow-md"
          >
            <Plus className="w-5 h-5 mr-2" />
            Log Workout
          </Button>
        </div>

        {/* Meal Substitute Modal */}
        <AnimatePresence>
          {substituteMeal && (
            <MealSubstitute
              meal={substituteMeal}
              goal={activeGoal}
              onSubstitute={handleSubstituteMeal}
              onClose={() => setSubstituteMeal(null)}
            />
          )}
        </AnimatePresence>

        {/* Forms */}
        <AnimatePresence>
          {showMealForm && mealFormType === 'restaurant' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <RestaurantMealForm
                onSubmit={handleAddMeal}
                onCancel={() => {
                  setShowMealForm(false);
                  setMealFormType(null);
                }}
              />
            </motion.div>
          )}

          {showMealForm && mealFormType === 'homemade' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <HomemadeMealForm
                onSubmit={handleAddMeal}
                onCancel={() => {
                  setShowMealForm(false);
                  setMealFormType(null);
                }}
              />
            </motion.div>
          )}

          {showWorkoutForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <WorkoutForm
                onSubmit={handleAddWorkout}
                onCancel={() => setShowWorkoutForm(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Cards */}
          <div className="lg:col-span-2 space-y-6">
            <DailyBalance
              meals={meals}
              workouts={workouts}
              dailyTarget={dailyTarget}
            />

            <CompensationEngine
              meals={meals}
              workouts={workouts}
              dailyTarget={dailyTarget}
            />

            <MacroBreakdown meals={meals} goal={activeGoal} />
          </div>

          {/* Right Column - Quick Summary */}
          <div className="space-y-6">
            {/* Today's Meals */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Utensils className="w-5 h-5 text-amber-600" />
                Today's Meals
              </h3>
              <div>
                {meals.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No meals logged yet</p>
                ) : (
                  <div className="space-y-3">
                    {meals.map(meal => (
                      <div key={meal.id} className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border border-amber-100">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900">{meal.meal_name}</p>
                            {meal.restaurant_name && (
                              <p className="text-xs text-gray-600 mt-0.5">{meal.restaurant_name}</p>
                            )}
                            <p className="text-sm font-bold text-amber-600 mt-1">{meal.calories} cal</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSubstituteMeal(meal)}
                            className="h-8 px-2 hover:bg-white"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                </div>
                </div>

                {/* Today's Workouts */}
                <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Flame className="w-5 h-5 text-red-600" />
                Today's Workouts
                </h3>
                <div>
                {workouts.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No workouts logged yet</p>
                ) : (
                  <div className="space-y-3">
                    {workouts.map(workout => (
                      <div key={workout.id} className="p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg border border-red-100">
                        <p className="font-semibold text-gray-900">{workout.name}</p>
                        <p className="text-xs text-gray-600 mt-0.5">{workout.duration_minutes} min • {workout.intensity}</p>
                        <p className="text-sm font-bold text-red-600 mt-1">{workout.calories_burned} cal burned</p>
                      </div>
                    ))}
                  </div>
                )}
                </div>
                </div>

                {/* Goal Status */}
                {activeGoal && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  Active Goal
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Goal Type</p>
                    <p className="text-base font-bold text-gray-900 capitalize">
                      {activeGoal.goal_type.replace('_', ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Daily Target</p>
                    <p className="text-base font-bold text-blue-600">{activeGoal.daily_calorie_target} cal</p>
                  </div>
                </div>
                </div>
                )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}