import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Utensils, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

export default function History() {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const dateStr = selectedDate.toISOString().split('T')[0];

  const { data: meals = [] } = useQuery({
    queryKey: ['meals-history', dateStr],
    queryFn: () => base44.entities.Meal.filter({ date: dateStr }),
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts-history', dateStr],
    queryFn: () => base44.entities.WorkoutLog.filter({ date: dateStr }),
  });

  const { data: allMeals = [] } = useQuery({
    queryKey: ['all-meals'],
    queryFn: () => base44.entities.Meal.list('-date', 100),
  });

  const { data: allWorkouts = [] } = useQuery({
    queryKey: ['all-workouts'],
    queryFn: () => base44.entities.WorkoutLog.list('-date', 100),
  });

  const handlePrevDay = () => {
    setSelectedDate(subDays(selectedDate, 1));
  };

  const handleNextDay = () => {
    setSelectedDate(new Date(selectedDate.getTime() + 86400000));
  };

  const totalMealCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalBurnedCalories = workouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
  const netCalories = totalMealCalories - totalBurnedCalories;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">History</h1>
          <p className="text-gray-600">Review your nutrition and activity logs</p>
        </div>

        {/* Date Picker */}
        <Card className="shadow-lg border-0">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevDay}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <div className="text-center flex-1">
                <h2 className="text-2xl font-bold text-gray-900">
                  {format(selectedDate, 'EEEE')}
                </h2>
                <p className="text-sm text-gray-600">
                  {format(selectedDate, 'MMMM d, yyyy')}
                </p>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextDay}
                disabled={selectedDate.toDateString() === new Date().toDateString()}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Daily Summary */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="shadow-lg border-0">
            <CardContent className="pt-6 text-center">
              <Utensils className="w-8 h-8 text-amber-600 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-1">Meals</p>
              <p className="text-2xl font-bold text-gray-900">{totalMealCalories}</p>
              <p className="text-xs text-gray-500 mt-1">calories</p>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-0">
            <CardContent className="pt-6 text-center">
              <Flame className="w-8 h-8 text-red-600 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-1">Workouts</p>
              <p className="text-2xl font-bold text-gray-900">{totalBurnedCalories}</p>
              <p className="text-xs text-gray-500 mt-1">calories burned</p>
            </CardContent>
          </Card>
          <Card className={`shadow-lg border-0 ${netCalories > 0 ? 'bg-orange-50' : 'bg-green-50'}`}>
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-gray-600 mb-1">Net Calories</p>
              <p className={`text-2xl font-bold ${netCalories > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                {netCalories}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {netCalories > 0 ? 'above baseline' : 'under baseline'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Meals & Workouts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Meals */}
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Utensils className="w-5 h-5 text-amber-600" />
                Meals
              </CardTitle>
            </CardHeader>
            <CardContent>
              {meals.length === 0 ? (
                <p className="text-gray-600 text-center py-8">No meals logged for this date</p>
              ) : (
                <div className="space-y-3">
                  {meals.map(meal => (
                    <div key={meal.id} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold text-gray-900">{meal.meal_name}</h3>
                          <p className="text-sm text-gray-600">{meal.restaurant_name}</p>
                        </div>
                        <span className="text-sm font-bold text-amber-600">{meal.calories} cal</span>
                      </div>
                      {(meal.protein || meal.carbs || meal.fat) && (
                        <div className="flex gap-4 text-xs text-gray-600 mt-2">
                          {meal.protein && <span>P: {meal.protein}g</span>}
                          {meal.carbs && <span>C: {meal.carbs}g</span>}
                          {meal.fat && <span>F: {meal.fat}g</span>}
                        </div>
                      )}
                      {meal.notes && (
                        <p className="text-xs text-gray-500 italic mt-2">{meal.notes}</p>
                      )}
                      <span className="inline-block mt-2 text-xs px-2 py-1 bg-amber-100 text-amber-800 rounded">
                        {meal.meal_type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Workouts */}
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-red-600" />
                Workouts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {workouts.length === 0 ? (
                <p className="text-gray-600 text-center py-8">No workouts logged for this date</p>
              ) : (
                <div className="space-y-3">
                  {workouts.map(workout => (
                    <div key={workout.id} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold text-gray-900">{workout.name}</h3>
                          <p className="text-sm text-gray-600">{workout.workout_type}</p>
                        </div>
                        <span className="text-sm font-bold text-red-600">{workout.calories_burned} cal</span>
                      </div>
                      <div className="flex gap-4 text-xs text-gray-600 mt-2">
                        <span>{workout.duration_minutes} min</span>
                        <span className="capitalize">{workout.intensity} intensity</span>
                      </div>
                      {workout.notes && (
                        <p className="text-xs text-gray-500 italic mt-2">{workout.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Weekly Overview */}
        <Card className="shadow-lg border-0">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {[...allMeals.slice(0, 3), ...allWorkouts.slice(0, 3)]
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, 10)
                .map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium text-gray-900">
                        {item.meal_name || item.name}
                      </p>
                      <p className="text-xs text-gray-600">
                        {format(new Date(item.date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-bold ${item.meal_name ? 'text-amber-600' : 'text-red-600'}`}>
                        {item.calories || item.calories_burned} cal
                      </span>
                      <p className="text-xs text-gray-600">
                        {item.meal_name ? '🍽️ Meal' : '🏃 Workout'}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}