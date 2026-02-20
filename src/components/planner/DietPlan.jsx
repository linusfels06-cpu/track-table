import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, CheckCircle, Utensils, ChefHat } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import RecipeDetails from './RecipeDetails';

export default function DietPlan({ plan, weeklySelections, weekDays }) {
  const [selectedMeal, setSelectedMeal] = useState(null);
  return (
    <>
      <AnimatePresence>
        {selectedMeal && (
          <RecipeDetails 
            meal={selectedMeal} 
            onClose={() => setSelectedMeal(null)} 
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="shadow-lg border-0 bg-gradient-to-br from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-600" />
            Your Personalized Diet Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Weekly Summary */}
          {plan.weekly_summary && (
            <div className="bg-white rounded-lg p-4 border-2 border-purple-200">
              <p className="text-gray-700 leading-relaxed">{plan.weekly_summary}</p>
            </div>
          )}

          {/* Daily Plans */}
          <div className="space-y-4">
            {plan.daily_plans?.map((dayPlan, dayIndex) => {
              const dayDate = weekDays?.[dayIndex];
              const restaurantMeals = weeklySelections?.[dayIndex] || [];
              
              if (!dayDate) return null;
              
              return (
                <motion.div
                  key={dayIndex}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: dayIndex * 0.1 }}
                >
                  <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-lg text-gray-900">{dayPlan.day}</h3>
                        <span className="text-sm text-gray-600">{format(dayDate, 'MMM d')}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Restaurant Meals */}
                      {restaurantMeals.length > 0 && (
                        <div className="bg-amber-50 rounded-lg p-3 border-2 border-amber-400 shadow-md">
                          <p className="text-xs font-semibold text-amber-900 mb-2 flex items-center gap-1">
                            <Utensils className="w-3 h-3" />
                            Restaurant Meals
                          </p>
                          {restaurantMeals.map((meal, idx) => (
                            <div key={idx} className="text-sm text-gray-700 mb-1 font-medium">
                              • {meal.dish} at {meal.restaurant} ({meal.calories} cal)
                            </div>
                          ))}
                        </div>
                      )}


                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Tips */}
          {plan.tips && plan.tips.length > 0 && (
            <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-purple-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Pro Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {plan.tips.map((tip, idx) => (
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.1 }}
                      className="flex items-start gap-2 text-sm text-gray-700"
                    >
                      <span className="text-purple-600 font-bold">✓</span>
                      <span>{tip}</span>
                    </motion.li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </motion.div>
    </>
  );
}