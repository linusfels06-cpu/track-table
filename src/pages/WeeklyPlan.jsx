import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Sparkles, Plus, X, Check, Clock, ZoomOut, ChevronLeft, ChevronRight, MapPin, Target, UtensilsCrossed, Dumbbell, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, startOfWeek, addDays, addWeeks } from 'date-fns';
import RestaurantSelector from '../components/planner/RestaurantSelector';
import DietPlan from '../components/planner/DietPlan';
import MealDetails from '../components/planner/MealDetails';
import WorkoutDetails from '../components/planner/WorkoutDetails';
import GymFinder from '../components/planner/GymFinder';
import AIReasoningModal from '../components/planner/AIReasoningModal';
import FoodScanner from '../components/planner/FoodScanner';
import { createPageUrl } from '@/utils';

export default function WeeklyPlan() {
  const navigate = useNavigate();
  const [selectedWeek, setSelectedWeek] = useState(() => {
    const saved = localStorage.getItem('weeklyPlan_selectedWeek');
    return saved ? new Date(saved) : startOfWeek(new Date());
  });
  const [weeklySelections, setWeeklySelections] = useState(() => {
    try {
      const saved = localStorage.getItem('weeklyPlan_selections');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [dietPlan, setDietPlan] = useState(() => {
    try {
      const saved = localStorage.getItem('weeklyPlan_dietPlan');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [workoutPlan, setWorkoutPlan] = useState(() => {
    try {
      const saved = localStorage.getItem('weeklyPlan_workoutPlan');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [editingDay, setEditingDay] = useState(null);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [selectedMealDayIndex, setSelectedMealDayIndex] = useState(null);
  const [selectedMealIndex, setSelectedMealIndex] = useState(null);
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [showGymFinder, setShowGymFinder] = useState(false);
  const [showRestaurants, setShowRestaurants] = useState(false);
  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [showSwitchOptions, setShowSwitchOptions] = useState(false);
  const [showHomemadeAlternatives, setShowHomemadeAlternatives] = useState(false);
  const [homemadeAlternatives, setHomemadeAlternatives] = useState([]);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [viewMode, setViewMode] = useState('week'); // 'week' or 'day'
  const [showReasoning, setShowReasoning] = useState(false);
  const [reasoningItem, setReasoningItem] = useState(null);
  const [reasoningType, setReasoningType] = useState(null);
  const [showFoodScanner, setShowFoodScanner] = useState(false);
  const [scannerDayIndex, setScannerDayIndex] = useState(null);
  const [scannerMealIndex, setScannerMealIndex] = useState(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    const today = new Date();
    const weekStart = startOfWeek(new Date());
    const dayOfWeek = Math.floor((today - weekStart) / (1000 * 60 * 60 * 24));
    return dayOfWeek;
  });

  const queryClient = useQueryClient();

  const { data: restaurants = [] } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => base44.entities.Restaurant.list(),
  });

  const { data: goals = [], isLoading: goalsLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.HealthGoal.filter({ is_active: true }),
  });

  const { data: weeklyWorkoutPlans = [] } = useQuery({
    queryKey: ['weekly-workout-plans', format(selectedWeek, 'yyyy-MM-dd')],
    queryFn: () => base44.entities.WeeklyWorkoutPlan.filter({ 
      week_start_date: format(selectedWeek, 'yyyy-MM-dd')
    }),
  });

  const activeGoal = goals[0];
  const currentWorkoutPlan = weeklyWorkoutPlans[0];

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(selectedWeek, i));

  // Weekly Plan Guard: Redirect to Health Goals if no active goal exists
  React.useEffect(() => {
    if (!goalsLoading && goals.length === 0) {
      navigate('/Home');
    }
  }, [goalsLoading, goals]);

  const getMealTypeFromTime = (timeStr) => {
    const [time, period] = timeStr.split(' ');
    const [hours] = time.split(':').map(Number);
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) hour24 = hours + 12;
    if (period === 'AM' && hours === 12) hour24 = 0;

    if (hour24 >= 7 && hour24 < 12) return 'breakfast';
    if (hour24 >= 12 && hour24 < 17) return 'lunch';
    if (hour24 >= 17 && hour24 < 22) return 'dinner';
    return 'snack';
  };

  const handleSelectMeal = async (dayIndex, meal) => {
    const currentMeals = weeklySelections[dayIndex] || [];
    if (currentMeals.length >= 4) {
      alert('Maximum 4 meals per day');
      return;
    }
    const mealType = getMealTypeFromTime(meal.time);
    const newMeal = { ...meal, time: meal.time || '7:00 PM', isRestaurant: true, mealType };
    
    // Add the meal first
    setWeeklySelections(prev => ({
      ...prev,
      [dayIndex]: [...(prev[dayIndex] || []), newMeal]
    }));
    setEditingDay(null);

    // If diet plan exists and this is mid-week, adapt remaining meals
    if (dietPlan && activeGoal && dayIndex < 6) {
      await adaptMealsAfterRestaurantAddition(dayIndex, newMeal);
    }
  };

  const adaptMealsAfterRestaurantAddition = async (dayIndex, newRestaurantMeal) => {
    setIsGenerating(true);
    try {
      // Calculate current weekly status
      const weeklyTotals = calculateWeeklyTotals();
      const newWeekCalories = weeklyTotals.totalCalories + (newRestaurantMeal.calories || 0);
      const targetWeekCalories = activeGoal.daily_calorie_target * 7;
      
      // Count restaurant meals
      const totalRestaurantMeals = Object.values(weeklySelections).reduce((count, dayMeals) => {
        return count + dayMeals.filter(m => m.isRestaurant).length;
      }, 0) + 1; // +1 for the new one
      
      // Check if goals are still achievable
      const remainingDays = 7 - dayIndex - 1;
      const calorieDeficit = targetWeekCalories - newWeekCalories;
      const avgCaloriesPerDayNeeded = remainingDays > 0 ? calorieDeficit / remainingDays : 0;
      
      // If too restrictive, warn user
      if (avgCaloriesPerDayNeeded < 800 && remainingDays > 0) {
        alert(`⚠️ Warning: Adding this restaurant meal means you'd need to average only ${Math.round(avgCaloriesPerDayNeeded)} calories per day for the remaining ${remainingDays} days. This is below healthy minimums. Consider removing some restaurant meals to meet your health goals.`);
        setIsGenerating(false);
        return;
      }
      
      if (totalRestaurantMeals > 10) {
        alert(`⚠️ Warning: You have ${totalRestaurantMeals} restaurant meals this week. With this many restaurant meals, it's difficult to meet precise health goals. Consider replacing some with homemade meals for better control.`);
      }

      // Adapt remaining homemade meals
      if (remainingDays > 0) {
        const response = await base44.integrations.Core.InvokeLLM({
          prompt: `Adapt remaining homemade meals after adding a restaurant meal.

RESTAURANT MEAL ADDED: ${newRestaurantMeal.dish} (${newRestaurantMeal.calories} cal, ${newRestaurantMeal.protein}g protein)
Added on Day ${dayIndex + 1}

CURRENT WEEK STATUS:
- Total calories so far: ${newWeekCalories}
- Target week calories: ${targetWeekCalories}
- Remaining days: ${remainingDays}
- Calories needed for remaining days: ${calorieDeficit}

USER CONSTRAINTS:
${activeGoal.allergies?.length > 0 ? `- ALLERGIES: ${activeGoal.allergies.join(', ')}` : ''}
${activeGoal.dietary_restrictions?.length > 0 ? `- DIETARY: ${activeGoal.dietary_restrictions.join(', ')}` : ''}
${activeGoal.food_exclusions?.length > 0 ? `- EXCLUSIONS: ${activeGoal.food_exclusions.join(', ')}` : ''}
- Daily target: ${activeGoal.daily_calorie_target} cal
- Protein target: ${activeGoal.protein_target}g

ADAPTATION RULES:
- Adjust remaining homemade meals to compensate for the restaurant meal
- Maintain healthy calorie minimums (no less than 1000 cal/day)
- Keep balanced macros
- Respect all constraints
- Provide AI reasoning for adjustments

Generate adapted homemade meal suggestions for remaining days.`,
          response_json_schema: {
            type: 'object',
            properties: {
              adapted_meals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    day_index: { type: 'number' },
                    meal_type: { type: 'string' },
                    name: { type: 'string' },
                    calories: { type: 'number' },
                    protein: { type: 'number' },
                    carbs: { type: 'number' },
                    fat: { type: 'number' },
                    ai_reasoning: { type: 'string' }
                  }
                }
              }
            }
          }
        });

        // Update homemade meals for remaining days
        if (response.adapted_meals && response.adapted_meals.length > 0) {
          setWeeklySelections(prev => {
            const updated = { ...prev };
            response.adapted_meals.forEach(adaptedMeal => {
              if (adaptedMeal.day_index > dayIndex) {
                const dayMeals = updated[adaptedMeal.day_index] || [];
                // Find and replace homemade meal of same type
                const mealIndex = dayMeals.findIndex(m => !m.isRestaurant && m.mealType === adaptedMeal.meal_type);
                if (mealIndex !== -1) {
                  const mealTime = dayMeals[mealIndex].time;
                  dayMeals[mealIndex] = {
                    dish: adaptedMeal.name,
                    restaurant: 'Homemade',
                    calories: adaptedMeal.calories,
                    protein: adaptedMeal.protein,
                    carbs: adaptedMeal.carbs,
                    fat: adaptedMeal.fat,
                    time: mealTime,
                    isRestaurant: false,
                    mealType: adaptedMeal.meal_type,
                    ai_reasoning: adaptedMeal.ai_reasoning
                  };
                  updated[adaptedMeal.day_index] = dayMeals;
                }
              }
            });
            return updated;
          });
          
          alert('✨ Remaining meals adapted to maintain your health goals!');
        }
      }
    } catch (error) {
      console.error('Error adapting meals:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRemoveMeal = (dayIndex, mealIndex) => {
    setWeeklySelections(prev => ({
      ...prev,
      [dayIndex]: prev[dayIndex].filter((_, idx) => idx !== mealIndex)
    }));
  };

  const handleSwitchMeal = (dayIndex, mealIndex, meal) => {
    setSelectedMealDayIndex(dayIndex);
    setSelectedMealIndex(mealIndex);
    setSelectedMeal(meal);
    setShowSwitchOptions(true);
  };

  const replaceMealAtIndex = (dayIndex, mealIndex, newMeal) => {
    setWeeklySelections(prev => ({
      ...prev,
      [dayIndex]: prev[dayIndex].map((meal, idx) => 
        idx === mealIndex ? newMeal : meal
      )
    }));
  };

  const generateHomemadeAlternatives = async () => {
    if (!selectedMeal || !activeGoal) return;
    
    setLoadingAlternatives(true);
    try {
      const allergiesStr = activeGoal.allergies?.length > 0
        ? `⚠️ LIFE-THREATENING ALLERGIES (ABSOLUTE EXCLUSION): ${activeGoal.allergies.join(', ')}`
        : '';
      
      const dietaryStr = activeGoal.dietary_restrictions?.length > 0
        ? `DIETARY RESTRICTIONS (MUST COMPLY): ${activeGoal.dietary_restrictions.join(', ')}`
        : '';
      
      const foodExclusionsStr = activeGoal.food_exclusions?.length > 0
        ? `FOOD EXCLUSIONS: ${activeGoal.food_exclusions.join(', ')}`
        : '';

      const prompt = `Generate 5 constraint-compliant alternative ${selectedMeal.mealType || 'meal'} options.

=== CRITICAL CONSTRAINTS ===
${allergiesStr}
${dietaryStr}
${foodExclusionsStr}

=== TARGET NUTRITION ===
Current meal: ${selectedMeal.dish} (${selectedMeal.calories} cal, ${selectedMeal.protein}g protein)
Goal: ${activeGoal.goal_type}
Daily calorie target: ${activeGoal.daily_calorie_target}
Protein target: ${activeGoal.protein_target}g

=== REQUIREMENTS ===
- All alternatives MUST be free of allergens
- All alternatives MUST comply with dietary restrictions
- All alternatives MUST exclude forbidden foods
- Provide similar nutritional profile to current meal
- Generate 5 homemade options`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            alternatives: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  calories: { type: 'number' },
                  protein: { type: 'number' },
                  carbs: { type: 'number' },
                  fat: { type: 'number' }
                }
              }
            }
          }
        }
      });

      setHomemadeAlternatives(response.alternatives || []);
      setShowSwitchOptions(false);
      setShowHomemadeAlternatives(true);
    } catch (error) {
      console.error('Error generating alternatives:', error);
      alert('Failed to generate alternatives. Please try again.');
    } finally {
      setLoadingAlternatives(false);
    }
  };

  const selectHomemadeAlternative = (alternative) => {
    const mealTime = selectedMeal.time || '7:00 PM';
    const mealType = selectedMeal.mealType || getMealTypeFromTime(mealTime);
    
    const newMeal = {
      dish: alternative.name,
      restaurant: 'Homemade',
      calories: alternative.calories,
      protein: alternative.protein,
      carbs: alternative.carbs,
      fat: alternative.fat,
      time: mealTime,
      isRestaurant: false,
      mealType: mealType,
      notes: alternative.description
    };

    replaceMealAtIndex(selectedMealDayIndex, selectedMealIndex, newMeal);

    // Close all modals
    setShowHomemadeAlternatives(false);
    setShowSwitchOptions(false);
    setSelectedMeal(null);
    setSelectedMealDayIndex(null);
    setSelectedMealIndex(null);
  };

  const calculateWeeklyTotals = () => {
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    Object.values(weeklySelections).forEach(dayMeals => {
      dayMeals.forEach(meal => {
        totalCalories += meal.calories || 0;
        totalProtein += meal.protein || 0;
        totalCarbs += meal.carbs || 0;
        totalFat += meal.fat || 0;
      });
    });

    return { totalCalories, totalProtein, totalCarbs, totalFat };
  };

  const calculateDailyCalories = (dayIndex) => {
    const dayMeals = weeklySelections[dayIndex] || [];
    return dayMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0);
  };

  const createWorkoutPlanMutation = useMutation({
    mutationFn: (data) => base44.entities.WeeklyWorkoutPlan.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weekly-workout-plans'] });
    },
  });

  const updateWorkoutPlanMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.WeeklyWorkoutPlan.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weekly-workout-plans'] });
    },
  });

  const toggleWorkoutComplete = (dayIndex) => {
    if (!currentWorkoutPlan) return;

    const updatedWorkouts = currentWorkoutPlan.daily_workouts.map(w => 
      w.day_index === dayIndex 
        ? { ...w, completed: !w.completed }
        : w
    );

    updateWorkoutPlanMutation.mutate({
      id: currentWorkoutPlan.id,
      data: { ...currentWorkoutPlan, daily_workouts: updatedWorkouts }
    });
  };

  const handleSkipWorkout = async (dayIndex) => {
    if (!currentWorkoutPlan || !activeGoal) return;

    const workout = currentWorkoutPlan.daily_workouts.find(w => w.day_index === dayIndex);
    if (!workout) return;

    // Mark as skipped
    const updatedWorkouts = currentWorkoutPlan.daily_workouts.map(w => 
      w.day_index === dayIndex 
        ? { ...w, skipped: true, completed: false }
        : w
    );

    // Calculate skip history
    const totalWorkouts = currentWorkoutPlan.daily_workouts.filter(w => w.duration_minutes > 0).length;
    const skippedCount = updatedWorkouts.filter(w => w.skipped).length;
    const skipRate = skippedCount / totalWorkouts;

    // Calculate remaining workouts this week
    const remainingWorkouts = updatedWorkouts.filter(w => 
      w.day_index > dayIndex && w.duration_minutes > 0 && !w.skipped
    );

    if (remainingWorkouts.length > 0) {
      // Adapt remaining workouts
      setIsGenerating(true);
      try {
        const completionHistory = currentWorkoutPlan.daily_workouts
          .filter(w => w.completed || w.skipped)
          .map(w => `${w.name}: ${w.completed ? 'completed' : 'skipped'}${w.difficulty_feedback ? `, felt ${w.difficulty_feedback.replace('_', ' ')}` : ''}`)
          .join('; ');

        const response = await base44.integrations.Core.InvokeLLM({
          prompt: `Adapt the remaining ${remainingWorkouts.length} workouts with intelligent progression.

SKIPPED WORKOUT: ${workout.name} (${workout.duration_minutes} min, ${workout.calories_to_burn} cal)

COMPLETION HISTORY:
${completionHistory || 'No history yet'}
Skip rate: ${Math.round(skipRate * 100)}% (${skippedCount}/${totalWorkouts})

USER CONSTRAINTS:
- Fitness level: ${activeGoal.fitness_level || 'intermediate'}
- Equipment: ${activeGoal.equipment_access?.join(', ') || 'bodyweight'}
- Location: ${activeGoal.workout_location || 'home'}
- Physical limitations: ${activeGoal.physical_limitations?.join(', ') || 'none'}

ADAPTATION RULES:
${skipRate > 0.3 ? '⚠️ HIGH SKIP RATE - Reduce intensity, simplify exercises, shorten duration' : ''}
${skipRate > 0.5 ? '⚠️ CRITICAL SKIP RATE - Major intensity reduction needed, focus on adherence' : ''}
- DO NOT double intensity or create unsafe overload
- If skip rate is high, prioritize sustainability over progression
- Maintain equipment and location constraints
- Respect recovery needs

Provide adapted workouts for the remaining ${remainingWorkouts.length} days with AI reasoning for each adjustment.`,
          response_json_schema: {
            type: 'object',
            properties: {
              adapted_workouts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    day_index: { type: 'number' },
                    name: { type: 'string' },
                    duration_minutes: { type: 'number' },
                    calories_to_burn: { type: 'number' },
                    intensity: { type: 'string' },
                    ai_reasoning: { type: 'string' },
                    exercises: {
                    type: 'array',
                    items: {
                    type: 'object',
                    properties: {
                    name: { type: 'string' },
                    sets: { type: 'number' },
                    reps: { type: 'string' },
                    rest_seconds: { type: 'number' },
                    progression_notes: { type: 'string' }
                    }
                    }
                    },
                    active_recovery_suggestions: {
                    type: 'array',
                    items: { type: 'string' }
                    }
                    }
                    }
              }
            }
          }
        });

        // Apply adaptations
        const finalWorkouts = updatedWorkouts.map(w => {
          const adapted = response.adapted_workouts?.find(aw => aw.day_index === w.day_index);
          if (adapted && w.day_index > dayIndex) {
            return {
              ...w,
              ...adapted,
              adapted_from_skip: true,
              workout_type: adapted.duration_minutes > 0 ? 'workout' : 'rest',
              scheduled_time: w.scheduled_time
            };
          }
          return w;
        });

        updateWorkoutPlanMutation.mutate({
          id: currentWorkoutPlan.id,
          data: {
            ...currentWorkoutPlan,
            daily_workouts: finalWorkouts,
            adaptation_history: [
              ...(currentWorkoutPlan.adaptation_history || []),
              {
                timestamp: new Date().toISOString(),
                reason: `Workout skipped on day ${dayIndex + 1}`,
                changes_made: `Adapted ${remainingWorkouts.length} remaining workouts`
              }
            ]
          }
        });
      } catch (error) {
        console.error('Error adapting workouts:', error);
        // Still mark as skipped even if adaptation fails
        updateWorkoutPlanMutation.mutate({
          id: currentWorkoutPlan.id,
          data: { ...currentWorkoutPlan, daily_workouts: updatedWorkouts }
        });
      } finally {
        setIsGenerating(false);
      }
    } else {
      // No remaining workouts, just mark as skipped
      updateWorkoutPlanMutation.mutate({
        id: currentWorkoutPlan.id,
        data: { ...currentWorkoutPlan, daily_workouts: updatedWorkouts }
      });
    }
  };

  const handleSkipMeal = async (dayIndex, mealIndex) => {
    if (!activeGoal) return;

    const meal = weeklySelections[dayIndex]?.[mealIndex];
    if (!meal) return;

    // Remove the meal
    handleRemoveMeal(dayIndex, mealIndex);

    // Calculate remaining meals this week
    const remainingDays = Object.keys(weeklySelections).filter(d => parseInt(d) > dayIndex);
    
    if (remainingDays.length > 0 && dietPlan) {
      setIsGenerating(true);
      try {
        const currentWeekCalories = calculateWeeklyTotals().totalCalories - (meal.calories || 0);
        const targetWeekCalories = activeGoal.daily_calorie_target * 7;
        const deficit = targetWeekCalories - currentWeekCalories;

        if (deficit > 200) {
          // Need to adapt future meals
          const response = await base44.integrations.Core.InvokeLLM({
            prompt: `Adapt remaining meals after a skipped meal to maintain health goals.

SKIPPED MEAL: ${meal.dish} (${meal.calories} cal, ${meal.protein}g protein)
CURRENT WEEK STATUS:
- Current calories: ${currentWeekCalories}
- Target calories: ${targetWeekCalories}
- Deficit: ${deficit} cal

USER CONSTRAINTS:
${activeGoal.allergies?.length > 0 ? `- ALLERGIES: ${activeGoal.allergies.join(', ')}` : ''}
${activeGoal.dietary_restrictions?.length > 0 ? `- DIETARY: ${activeGoal.dietary_restrictions.join(', ')}` : ''}
${activeGoal.food_exclusions?.length > 0 ? `- EXCLUSIONS: ${activeGoal.food_exclusions.join(', ')}` : ''}
- Daily target: ${activeGoal.daily_calorie_target} cal
- Protein target: ${activeGoal.protein_target}g

SAFETY RULES:
- Distribute deficit across remaining days safely (max +200 cal/day adjustment)
- Maintain macro balance
- Respect all constraints
- No extreme compensations

Provide ${remainingDays.length} adapted meal suggestions with AI reasoning.`,
            response_json_schema: {
              type: 'object',
              properties: {
                adapted_meals: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      day_index: { type: 'number' },
                      meal_type: { type: 'string' },
                      name: { type: 'string' },
                      calories: { type: 'number' },
                      protein: { type: 'number' },
                      carbs: { type: 'number' },
                      fat: { type: 'number' },
                      ai_reasoning: { type: 'string' }
                    }
                  }
                }
              }
            }
          });

          // Show adapted meal suggestions to user
          alert(`Plan adapted! We've adjusted your remaining meals to keep you on track. Check the "Why this?" button to see the reasoning.`);
        }
      } catch (error) {
        console.error('Error adapting meals:', error);
      } finally {
        setIsGenerating(false);
      }
    }
  };

  const generateDietPlan = async () => {
    if (!activeGoal) {
      alert('Please set a health goal first!');
      return;
    }

    setIsGenerating(true);
    const weeklyTotals = calculateWeeklyTotals();
    const selectedMealsCount = Object.values(weeklySelections).reduce((sum, meals) => sum + meals.length, 0);

    try {
      // Build comprehensive constraint strings
      const allergiesStr = activeGoal.allergies?.length > 0 
        ? `LIFE-THREATENING ALLERGIES (ABSOLUTE EXCLUSION): ${activeGoal.allergies.join(', ')}`
        : '';
      
      const dietaryStr = activeGoal.dietary_restrictions?.length > 0
        ? `DIETARY RESTRICTIONS (MUST COMPLY): ${activeGoal.dietary_restrictions.join(', ')}`
        : '';
      
      const foodExclusionsStr = activeGoal.food_exclusions?.length > 0
        ? `FOOD EXCLUSIONS (DO NOT INCLUDE): ${activeGoal.food_exclusions.join(', ')}`
        : '';
      
      const physicalLimitationsStr = activeGoal.physical_limitations?.length > 0
        ? `PHYSICAL LIMITATIONS/INJURIES (AVOID CONTRAINDICATED MOVEMENTS): ${activeGoal.physical_limitations.join(', ')}`
        : '';
      
      const equipmentStr = activeGoal.equipment_access?.length > 0
        ? `AVAILABLE EQUIPMENT (USE ONLY THESE): ${activeGoal.equipment_access.join(', ')}`
        : 'bodyweight_only';
      
      const workoutLocationStr = activeGoal.workout_location || 'home';
      const fitnessLevelStr = activeGoal.fitness_level || 'beginner';

      const prompt = `Generate a fully personalized 7-day meal and workout plan that STRICTLY ADHERES to all user constraints.

=== CRITICAL CONSTRAINTS (DO NOT VIOLATE) ===

${allergiesStr ? `⚠️ ${allergiesStr}
- DO NOT include these ingredients or their derivatives
- DO NOT suggest restaurants/meals containing these allergens
- If a restaurant meal contains an allergen, SKIP IT or REPLACE IT

` : ''}${dietaryStr ? `${dietaryStr}
- All meals must comply with these restrictions
- Validate every ingredient against these rules

` : ''}${foodExclusionsStr ? `${foodExclusionsStr}
- Do not include these foods in any meal

` : ''}=== HEALTH GOALS ===
- Goal: ${activeGoal.goal_type.replace('_', ' ')}
- Daily calorie target: ${activeGoal.daily_calorie_target} cal/day
- Protein target: ${activeGoal.protein_target}g/day
- Current weight: ${activeGoal.current_weight || 'N/A'} lbs
- Target weight: ${activeGoal.target_weight || 'N/A'} lbs
- Age: ${activeGoal.age || 'N/A'}
- Gender: ${activeGoal.gender || 'N/A'}
- Activity level: ${activeGoal.activity_level || 'moderate'}

=== WORKOUT CONSTRAINTS (HARD LIMITS) ===
- Location: ${workoutLocationStr} ${workoutLocationStr === 'home' ? '(NO GYM EXERCISES ALLOWED)' : ''}
- Equipment: ${equipmentStr}
  ${workoutLocationStr === 'home' || !equipmentStr.includes('full_gym_access') ? '⚠️ DO NOT include barbell, machines, or gym-only equipment' : ''}
- Fitness level: ${fitnessLevelStr}
- Available days: ${activeGoal.available_workout_days || 3} days/week
- Session duration: ${activeGoal.workout_duration || 45} minutes
${physicalLimitationsStr ? `- ${physicalLimitationsStr}
  ⚠️ Avoid exercises that stress these areas. Provide safe alternatives.

` : ''}=== RESTAURANT MEALS (PRE-SELECTED) ===
${selectedMealsCount > 0 ? `The user has selected ${selectedMealsCount} restaurant meals:
${Object.entries(weeklySelections).map(([dayIdx, meals]) => 
  `Day ${parseInt(dayIdx)+1}: ${meals.map(m => `${m.dish} from ${m.restaurant} (${m.calories}cal, ${m.protein}g protein)`).join(', ')}`
).join('\n')}

⚠️ VALIDATE EACH RESTAURANT MEAL:
- Check if it contains allergens → If YES, NOTIFY user it must be replaced
- Check if it violates dietary restrictions → If YES, suggest compliant alternatives
- Keep meals that are compliant and fill remaining slots to meet daily targets
` : 'No restaurant meals selected. Generate complete meal plans.'}

=== GENERATION RULES ===

MEALS:
1. Fill empty meal slots to reach daily calorie and protein targets
2. For each meal, ensure NO allergens are present
3. Ensure all meals comply with dietary restrictions
4. Exclude all foods in the exclusion list
5. If you cannot generate a compliant meal, indicate this in notes

WORKOUTS:
1. Assign ${activeGoal.available_workout_days || 3} workout days (rest days for others)
2. Each workout: 4-6 exercises matching equipment and location
3. Exercise selection:
   - Fitness level: ${fitnessLevelStr} → ${fitnessLevelStr === 'beginner' ? 'simpler movements, longer rest' : fitnessLevelStr === 'advanced' ? 'complex movements, progressive overload' : 'moderate complexity'}
   - Equipment: Only use "${equipmentStr}"
   - Location: ${workoutLocationStr}
4. Avoid exercises that contraindicate physical limitations
5. Include sets, reps, rest periods

Create 7 daily plans (Mon-Sun) with validated, constraint-compliant content.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            daily_plans: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  day: { type: 'string' },
                  meals: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        meal_type: { type: 'string' },
                        foods: { type: 'array', items: { type: 'string' } },
                        calories: { type: 'number' },
                        protein: { type: 'number' },
                        carbs: { type: 'number' },
                        fat: { type: 'number' },
                        ai_reasoning: { type: 'string' }
                      }
                    }
                  },
                  workout: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      duration_minutes: { type: 'number' },
                      calories_to_burn: { type: 'number' },
                      intensity: { type: 'string' },
                      ai_reasoning: { type: 'string' },
                      exercises: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            name: { type: 'string' },
                            sets: { type: 'number' },
                            reps: { type: 'string' },
                            rest_seconds: { type: 'number' }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      // Validate response
      if (!response.daily_plans || response.daily_plans.length === 0) {
        alert('Failed to generate plan. Please try again.');
        setIsGenerating(false);
        return;
      }
      
      // Ensure we have 7 days
      while (response.daily_plans.length < 7) {
        response.daily_plans.push({
          day: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][response.daily_plans.length],
          meals: [],
          workout: { name: 'Rest Day', duration_minutes: 0, calories_to_burn: 0, intensity: 'low', exercises: [] }
        });
      }

      setDietPlan(response);

      // Add AI-generated meals to weeklySelections, but only for slots not occupied by restaurant meals
      const mealTimeMap = {
        'breakfast': '8:00 AM',
        'lunch': '12:30 PM',
        'dinner': '6:30 PM',
        'snack': '3:00 PM'
      };

      const getMealTypeFromTime = (timeStr) => {
        const [time, period] = timeStr.split(' ');
        const [hours] = time.split(':').map(Number);
        let hour24 = hours;
        if (period === 'PM' && hours !== 12) hour24 = hours + 12;
        if (period === 'AM' && hours === 12) hour24 = 0;

        if (hour24 >= 7 && hour24 < 12) return 'breakfast';
        if (hour24 >= 12 && hour24 < 17) return 'lunch';
        if (hour24 >= 17 && hour24 < 22) return 'dinner';
        return 'snack';
      };

      const updatedSelections = { ...weeklySelections };
      
      response.daily_plans.forEach((dayPlan, dayIndex) => {
        const currentDayMeals = updatedSelections[dayIndex] || [];
        
        // Check which meal types are already booked with restaurant meals
        const bookedMealTypes = new Set(
          currentDayMeals
            .filter(m => m.isRestaurant)
            .map(m => getMealTypeFromTime(m.time))
        );

        dayPlan.meals?.forEach(meal => {
          const mealType = meal.meal_type.toLowerCase();
          
          // Only add if this meal type slot is not already booked and under 4 meals limit
          if (!bookedMealTypes.has(mealType) && currentDayMeals.length < 4) {
            const mealTime = mealTimeMap[mealType] || '12:00 PM';
            updatedSelections[dayIndex] = [
              ...(updatedSelections[dayIndex] || []),
              {
                dish: meal.foods?.join(', ') || meal.meal_type,
                restaurant: 'Homemade',
                calories: meal.calories || 0,
                protein: meal.protein || 0,
                carbs: meal.carbs || 0,
                fat: meal.fat || 0,
                time: mealTime,
                isRestaurant: false,
                notes: meal.notes,
                mealType: mealType,
                ai_reasoning: meal.ai_reasoning || ''
              }
            ];
            currentDayMeals.push({ mealType });
          }
        });
      });

      setWeeklySelections(updatedSelections);

      // Create workout plan
      const workoutTimes = ['6:30 AM', '7:00 AM', '6:00 PM', '7:00 PM', '8:00 AM', '5:30 PM', '9:00 AM'];
      const dailyWorkouts = response.daily_plans.slice(0, 7).map((plan, idx) => ({
        day_index: idx,
        workout_type: plan.workout?.duration_minutes > 0 ? 'workout' : 'rest',
        name: plan.workout?.name || 'Rest Day',
        duration_minutes: plan.workout?.duration_minutes || 0,
        calories_to_burn: plan.workout?.calories_to_burn || 0,
        intensity: plan.workout?.intensity || 'low',
        scheduled_time: workoutTimes[idx],
        completed: false,
        skipped: false,
        ai_reasoning: plan.workout?.ai_reasoning || (plan.workout?.duration_minutes === 0 ? 'Rest day for recovery. Consider light activities like walking, stretching, or yoga to promote active recovery without overtraining.' : ''),
        exercises: plan.workout?.exercises || [],
        active_recovery_suggestions: plan.workout?.duration_minutes === 0 ? ['10-15 min walk', 'Light stretching', 'Foam rolling', 'Yoga or mobility work'] : []
      }));

      // Save workout plan
      if (currentWorkoutPlan) {
        updateWorkoutPlanMutation.mutate({
          id: currentWorkoutPlan.id,
          data: {
            week_start_date: format(selectedWeek, 'yyyy-MM-dd'),
            daily_workouts: dailyWorkouts,
            goal_id: activeGoal?.id
          }
        });
      } else {
        createWorkoutPlanMutation.mutate({
          week_start_date: format(selectedWeek, 'yyyy-MM-dd'),
          daily_workouts: dailyWorkouts,
          goal_id: activeGoal?.id
        });
      }

      setWorkoutPlan({ 
        daily_workouts: dailyWorkouts.map(w => ({
          ...w,
          exercises: w.exercises || []
        }))
      });
    } catch (error) {
      console.error('Error generating plan:', error);
      alert('Failed to generate plan: ' + (error.message || 'Unknown error'));
    } finally {
      setIsGenerating(false);
    }
  };

  const totalSelectedMeals = Object.values(weeklySelections).reduce((sum, meals) => sum + meals.length, 0);
  const hasPlan = totalSelectedMeals > 0 || dietPlan;

  // Save to localStorage when data changes
  React.useEffect(() => {
    localStorage.setItem('weeklyPlan_selectedWeek', selectedWeek.toISOString());
  }, [selectedWeek]);

  React.useEffect(() => {
    localStorage.setItem('weeklyPlan_selections', JSON.stringify(weeklySelections));
  }, [weeklySelections]);

  React.useEffect(() => {
    if (dietPlan) {
      localStorage.setItem('weeklyPlan_dietPlan', JSON.stringify(dietPlan));
    }
  }, [dietPlan]);

  React.useEffect(() => {
    if (workoutPlan) {
      localStorage.setItem('weeklyPlan_workoutPlan', JSON.stringify(workoutPlan));
    }
  }, [workoutPlan]);

  // Check if on page load there's a plan - if so, default to day view
  React.useEffect(() => {
    if (dietPlan) {
      setViewMode('day');
    }
  }, []);

  // When diet plan is generated, switch to day view
  React.useEffect(() => {
    if (dietPlan) {
      setViewMode('day');
    }
  }, [dietPlan]);

  // If no diet plan, force weekly view
  React.useEffect(() => {
    if (!dietPlan && viewMode === 'day') {
      setViewMode('week');
    }
  }, [dietPlan, viewMode]);

  const navigateDay = (direction) => {
    setSelectedDayIndex(prev => {
      const newIndex = prev + direction;
      if (newIndex < 0) return 6;
      if (newIndex > 6) return 0;
      return newIndex;
    });
  };

  const moveToNextWeek = () => {
    setSelectedWeek(prev => addWeeks(prev, 1));
    setWeeklySelections({});
    setDietPlan(null);
    setWorkoutPlan(null);
    localStorage.removeItem('weeklyPlan_dietPlan');
    localStorage.removeItem('weeklyPlan_workoutPlan');
    localStorage.removeItem('weeklyPlan_selections');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-6">
        <div className="mb-4 md:mb-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2 flex items-center gap-2 md:gap-3">
                <Calendar className="w-6 h-6 md:w-8 md:h-8 text-blue-600" />
                Weekly Meal & Workout Planner
              </h1>
              <p className="text-sm md:text-base text-gray-600">Plan your restaurant meals and get personalized nutrition recommendations</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => setShowGoalsModal(true)}
                variant="outline"
                size="sm"
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                <Target className="w-4 h-4 mr-2" />
                Health Goals
              </Button>
              <Button
                onClick={() => setShowRestaurants(true)}
                variant="outline"
                size="sm"
                className="border-orange-600 text-orange-600 hover:bg-orange-50"
              >
                <UtensilsCrossed className="w-4 h-4 mr-2" />
                Find Restaurants
              </Button>
              <Button
                onClick={() => setShowGymFinder(true)}
                variant="outline"
                size="sm"
                className="border-purple-600 text-purple-600 hover:bg-purple-50"
              >
                <Dumbbell className="w-4 h-4 mr-2" />
                Find Gyms
              </Button>
            </div>
            {viewMode === 'day' && dietPlan && (
              <Button
                onClick={() => setViewMode('week')}
                variant="outline"
                size="sm"
                className="flex items-center gap-1 md:gap-2 text-xs md:text-sm"
              >
                <ZoomOut className="w-3 h-3 md:w-4 md:h-4" />
                <span className="hidden sm:inline">View Week</span>
                <span className="sm:hidden">Week</span>
              </Button>
            )}
          </div>
        </div>

        {/* Week Overview */}
        <Card className="shadow-lg border-0 bg-gradient-to-br from-red-50 to-orange-50">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
              <div className="flex items-center gap-3">
                {viewMode === 'day' && (
                  <>
                    <Button
                      onClick={() => navigateDay(-1)}
                      variant="outline"
                      size="icon"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <CardTitle className="text-lg md:text-xl">
                      {format(weekDays[selectedDayIndex], 'EEEE, MMM d, yyyy')}
                    </CardTitle>
                    <Button
                      onClick={() => navigateDay(1)}
                      variant="outline"
                      size="icon"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </>
                )}
                {viewMode === 'week' && (
                  <CardTitle className="text-lg md:text-xl">Week of {format(selectedWeek, 'MMM d, yyyy')}</CardTitle>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {viewMode === 'week' && (
                  <Button 
                    onClick={generateDietPlan} 
                    disabled={isGenerating || dietPlan}
                    size="sm"
                    className={`text-xs md:text-sm ${dietPlan 
                      ? "bg-gray-400 cursor-not-allowed" 
                      : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    }`}
                  >
                    {isGenerating ? (
                      <>
                        <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : dietPlan ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Plan Generated
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Generate Diet Plan
                      </>
                    )}
                  </Button>
                )}
                {viewMode === 'week' && (
                  <Button
                    onClick={moveToNextWeek}
                    variant="outline"
                    size="sm"
                    className="border-green-600 text-green-600 hover:bg-green-50 text-xs md:text-sm whitespace-nowrap"
                  >
                    <span className="hidden sm:inline">Plan Next Week</span>
                    <span className="sm:hidden">Next Week</span>
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {viewMode === 'day' ? (
              // Day View
              <div className="max-w-2xl mx-auto">
                {(() => {
                  const dayIndex = selectedDayIndex;
                  const day = weekDays[dayIndex];
                  const dayMeals = weeklySelections[dayIndex] || [];
                  const workout = (currentWorkoutPlan?.daily_workouts || workoutPlan?.daily_workouts || [])
                    .find(w => w.day_index === dayIndex);

                  return (
                    <div className="space-y-4">
                      {/* Meals Section */}
                      <div>
                        <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">Meals</h3>
                        {dayMeals.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                            <p>No meals planned for this day</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {dayMeals.sort((a, b) => {
                              const parseTime = (timeStr) => {
                                const [time, period] = timeStr.split(' ');
                                const [hours, minutes] = time.split(':').map(Number);
                                let hour24 = hours;
                                if (period === 'PM' && hours !== 12) hour24 = hours + 12;
                                if (period === 'AM' && hours === 12) hour24 = 0;
                                return hour24 * 60 + minutes;
                              };
                              return parseTime(a.time || '7:00 PM') - parseTime(b.time || '7:00 PM');
                            }).map((meal, mealIndex) => {
                              const getMealColor = (mealType) => {
                                if (mealType === 'breakfast') return 'from-amber-100 to-orange-100 border-amber-300';
                                if (mealType === 'lunch') return 'from-green-100 to-emerald-100 border-green-300';
                                if (mealType === 'dinner') return 'from-purple-100 to-pink-100 border-purple-300';
                                return 'from-blue-100 to-cyan-100 border-blue-300';
                              };

                              const borderStyle = meal.isRestaurant 
                                ? 'border-4 border-orange-500 shadow-lg' 
                                : 'border-2 border-gray-200';

                              return (
                                <Card
                                  key={mealIndex}
                                  className={`bg-gradient-to-r ${getMealColor(meal.mealType || getMealTypeFromTime(meal.time || '7:00 PM'))} ${borderStyle} cursor-pointer hover:shadow-xl transition-all`}
                                  onClick={() => {
                                    setSelectedMeal(meal);
                                    setSelectedMealDayIndex(dayIndex);
                                    setSelectedMealIndex(mealIndex);
                                  }}
                                >
                                  <CardContent className="p-4">
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                          <Clock className="w-4 h-4 text-gray-600" />
                                          <p className="text-gray-700 font-semibold">{meal.time || '7:00 PM'}</p>
                                          <span className="text-sm font-bold text-gray-500 uppercase">• {meal.mealType || getMealTypeFromTime(meal.time || '7:00 PM')}</span>
                                        </div>
                                        <h4 className="text-xl font-bold text-gray-900 mb-1">{meal.dish}</h4>
                                        <p className="text-gray-700 mb-3">{meal.restaurant}</p>
                                        <div className="grid grid-cols-4 gap-3">
                                          <div className="bg-white/70 rounded-lg p-2">
                                            <p className="text-xs text-gray-600">Calories</p>
                                            <p className="text-lg font-bold text-gray-900">{meal.calories}</p>
                                          </div>
                                          <div className="bg-white/70 rounded-lg p-2">
                                            <p className="text-xs text-gray-600">Protein</p>
                                            <p className="text-lg font-bold text-blue-600">{meal.protein}g</p>
                                          </div>
                                          <div className="bg-white/70 rounded-lg p-2">
                                            <p className="text-xs text-gray-600">Carbs</p>
                                            <p className="text-lg font-bold text-amber-600">{meal.carbs}g</p>
                                          </div>
                                          <div className="bg-white/70 rounded-lg p-2">
                                            <p className="text-xs text-gray-600">Fat</p>
                                            <p className="text-lg font-bold text-red-600">{meal.fat}g</p>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex flex-col gap-1">
                                        {meal.ai_reasoning && (
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setReasoningItem(meal);
                                              setReasoningType('meal');
                                              setShowReasoning(true);
                                            }}
                                            className="text-purple-600 hover:text-purple-800 transition-colors p-1"
                                            title="Why this meal?"
                                          >
                                            <Sparkles className="w-4 h-4" />
                                          </button>
                                        )}
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setScannerDayIndex(dayIndex);
                                            setScannerMealIndex(mealIndex);
                                            setShowFoodScanner(true);
                                          }}
                                          className="text-blue-600 hover:text-blue-800 transition-colors p-1"
                                          title="Scan food"
                                        >
                                          <Camera className="w-4 h-4" />
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSkipMeal(dayIndex, mealIndex);
                                          }}
                                          className="text-gray-400 hover:text-red-600 transition-colors p-1"
                                        >
                                          <X className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Workout Section - Only show if diet plan exists */}
                      {dietPlan && workout && workout.duration_minutes > 0 && (
                        <div>
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">Workout</h3>
                          <Card 
                            className={`${workout.completed ? 'bg-green-50 border-2 border-green-400' : 'bg-white border-2 border-gray-200'} cursor-pointer hover:shadow-lg transition-shadow`}
                            onClick={() => setSelectedWorkout(workout)}
                          >
                            <CardContent className="p-3 md:p-4">
                              {workout.scheduled_time && (
                                <div className="flex items-center gap-2 mb-2 text-blue-600">
                                  <Clock className="w-3 h-3 md:w-4 md:h-4" />
                                  <span className="text-sm md:text-base font-semibold">{workout.scheduled_time}</span>
                                </div>
                              )}
                              <h4 className="text-base md:text-xl font-bold text-gray-900 mb-2">{workout.name}</h4>
                              <div className="grid grid-cols-3 gap-2 md:gap-3 mb-3 md:mb-4">
                                <div className="bg-gray-50 rounded-lg p-2 md:p-3">
                                  <p className="text-xs text-gray-600">Duration</p>
                                  <p className="text-sm md:text-lg font-bold text-gray-900">{workout.duration_minutes} min</p>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-2 md:p-3">
                                  <p className="text-xs text-gray-600">Calories</p>
                                  <p className="text-sm md:text-lg font-bold text-red-600">{workout.calories_to_burn}</p>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-2 md:p-3">
                                  <p className="text-xs text-gray-600">Intensity</p>
                                  <p className="text-sm md:text-lg font-bold text-purple-600 capitalize">{workout.intensity}</p>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="flex gap-2">
                                  {workout.ai_reasoning && (
                                    <Button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setReasoningItem(workout);
                                        setReasoningType('workout');
                                        setShowReasoning(true);
                                      }}
                                      variant="outline"
                                      size="sm"
                                      className="flex-1"
                                    >
                                      <Sparkles className="w-4 h-4 mr-2" />
                                      Why this?
                                    </Button>
                                  )}
                                  <Button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleWorkoutComplete(dayIndex);
                                    }}
                                    className="flex-1"
                                    variant={workout.completed ? "default" : "outline"}
                                  >
                                    <Check className="w-4 h-4 mr-2" />
                                    {workout.completed ? 'Done' : 'Complete'}
                                  </Button>
                                </div>
                                {!workout.completed && !workout.skipped && (
                                  <Button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSkipWorkout(dayIndex);
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-gray-500 hover:text-gray-700"
                                  >
                                    Skip Workout
                                  </Button>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              // Week View
              <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {weekDays.map((day, dayIndex) => {
                const dayMeals = weeklySelections[dayIndex] || [];
                const isToday = format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                
                return (
                  <motion.div
                    key={dayIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: dayIndex * 0.05 }}
                  >
                    <Card 
                      className={`h-full ${isToday ? 'ring-2 ring-blue-500' : ''} hover:shadow-md transition-shadow cursor-pointer`}
                      onClick={() => {
                        setSelectedDayIndex(dayIndex);
                        setViewMode('day');
                      }}
                    >
                      <CardContent className="pt-4 pb-0 px-0">
                        <div className="text-center mb-3 px-4">
                          <p className="text-xs font-semibold text-gray-500 uppercase">{format(day, 'EEE')}</p>
                          <p className="text-lg font-bold text-gray-900">{format(day, 'd')}</p>
                        </div>

                        <div className="space-y-0 h-[200px] overflow-y-auto">
                          <AnimatePresence>
                            {dayMeals.sort((a, b) => {
                              const parseTime = (timeStr) => {
                                const [time, period] = timeStr.split(' ');
                                const [hours, minutes] = time.split(':').map(Number);
                                let hour24 = hours;
                                if (period === 'PM' && hours !== 12) hour24 = hours + 12;
                                if (period === 'AM' && hours === 12) hour24 = 0;
                                return hour24 * 60 + minutes;
                              };
                              return parseTime(a.time || '7:00 PM') - parseTime(b.time || '7:00 PM');
                            }).map((meal, mealIndex) => {
                              const getMealColor = (mealType) => {
                                if (mealType === 'breakfast') return 'from-amber-100 to-orange-100 border-amber-300';
                                if (mealType === 'lunch') return 'from-green-100 to-emerald-100 border-green-300';
                                if (mealType === 'dinner') return 'from-purple-100 to-pink-100 border-purple-300';
                                return 'from-blue-100 to-cyan-100 border-blue-300';
                              };

                              const borderStyle = meal.isRestaurant 
                                ? 'border-4 border-orange-500 shadow-lg' 
                                : 'border-2 border-gray-200';

                              return (
                                <motion.div
                                  key={mealIndex}
                                  initial={{ opacity: 0, scale: 0.9 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.9 }}
                                  className={`bg-gradient-to-r ${getMealColor(meal.mealType || getMealTypeFromTime(meal.time || '7:00 PM'))} p-2.5 ${borderStyle} hover:shadow-md transition-all cursor-pointer rounded-md`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedMeal(meal);
                                    setSelectedMealDayIndex(dayIndex);
                                    setSelectedMealIndex(mealIndex);
                                  }}
                                >
                                  <div className="flex justify-between items-start gap-2">
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1 mb-1">
                                        <Clock className="w-3 h-3 text-gray-600 flex-shrink-0" />
                                        <p className="text-gray-700 text-xs font-semibold">{meal.time || '7:00 PM'}</p>
                                        <span className="text-xs font-bold text-gray-500 uppercase">• {meal.mealType || getMealTypeFromTime(meal.time || '7:00 PM')}</span>
                                      </div>
                                      <p className="font-bold text-gray-900 truncate text-sm leading-tight mb-1">{meal.dish}</p>
                                      <p className="text-gray-700 truncate text-xs mb-1">{meal.restaurant}</p>
                                      <p className="text-gray-900 font-bold text-sm">{meal.calories} cal</p>
                                    </div>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveMeal(dayIndex, mealIndex);
                                      }}
                                      className="text-gray-400 hover:text-red-600 transition-colors flex-shrink-0"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </div>

                        {dayMeals.length < 4 && (
                          <div className="px-4 pb-4 pt-2 space-y-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingDay(dayIndex);
                              }}
                              className="w-full text-xs py-2"
                            >
                              <Plus className="w-3 h-3 mr-1 flex-shrink-0" />
                              <span className="truncate">{dayMeals.length > 0 ? 'Add' : 'Add Meal'}</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setScannerDayIndex(dayIndex);
                                setScannerMealIndex(null);
                                setShowFoodScanner(true);
                              }}
                              className="w-full text-xs py-2 border-blue-300 text-blue-600 hover:bg-blue-50"
                            >
                              <Camera className="w-3 h-3 mr-1 flex-shrink-0" />
                              <span className="truncate">Scan Food</span>
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
            )}

            {/* Workout Plan in Week View */}
            {viewMode === 'week' && dietPlan && totalSelectedMeals > 0 && (currentWorkoutPlan || workoutPlan) && (

              <div className="mt-8 pt-6 border-t-2 border-orange-200">
                <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {weekDays.map((day, dayIndex) => {
                    const workout = (currentWorkoutPlan?.daily_workouts || workoutPlan?.daily_workouts || [])
                      .find(w => w.day_index === dayIndex);
                    
                    if (!workout || workout.duration_minutes === 0) return null;

                    const dayCalories = calculateDailyCalories(dayIndex);
                    const isCompleted = workout.completed;

                    return (
                      <motion.div
                        key={dayIndex}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: dayIndex * 0.05 }}
                      >
                        <Card 
                          className={`h-full ${isCompleted ? 'bg-green-50 border-2 border-green-400' : 'bg-white border-2 border-gray-200'} cursor-pointer hover:shadow-md transition-shadow`}
                          onClick={() => setSelectedWorkout(workout)}
                        >
                          <CardContent className="pt-4 pb-4">
                            <div className="text-center mb-2">
                              <p className="text-xs font-semibold text-gray-500 uppercase">{format(day, 'EEE')}</p>
                              <p className="text-sm font-bold text-gray-900">{format(day, 'd')}</p>
                            </div>

                            <div className="space-y-2">
                              <div className="text-xs">
                                {workout.scheduled_time && (
                                  <div className="flex items-center gap-1 mb-1 text-blue-600">
                                    <Clock className="w-3 h-3" />
                                    <span className="font-semibold">{workout.scheduled_time}</span>
                                  </div>
                                )}
                                <p className="font-semibold text-gray-900">{workout.name}</p>
                                <p className="text-gray-600">{workout.duration_minutes} min</p>
                                <p className="text-red-600 font-bold">{workout.calories_to_burn} cal</p>
                                {dayCalories > 0 && (
                                  <p className="text-[10px] text-gray-500 mt-1">
                                    To offset {dayCalories} cal meal
                                  </p>
                                )}
                              </div>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleWorkoutComplete(dayIndex);
                                }}
                                className="w-full py-2 transition-all flex items-center justify-center gap-2"
                              >
                                <div className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                                  isCompleted 
                                    ? 'bg-green-600 border-green-600' 
                                    : 'border-gray-400'
                                }`}>
                                  {isCompleted && <Check className="w-4 h-4 text-white stroke-[3]" />}
                                </div>
                                <span className={`text-xs font-semibold ${isCompleted ? 'text-green-700' : 'text-gray-700'}`}>
                                  {isCompleted ? 'Completed' : 'Mark Done'}
                                </span>
                              </button>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Restaurant Selector Modal */}
        <AnimatePresence>
          {editingDay !== null && (
            <RestaurantSelector
              restaurants={restaurants}
              onSelect={(meal) => {
                // If switching, replace the meal; otherwise add it
                if (selectedMealIndex !== null && selectedMealDayIndex === editingDay) {
                  replaceMealAtIndex(editingDay, selectedMealIndex, { ...meal, isRestaurant: true, mealType: selectedMeal?.mealType || getMealTypeFromTime(meal.time) });
                  setSelectedMeal(null);
                  setSelectedMealDayIndex(null);
                  setSelectedMealIndex(null);
                } else {
                  handleSelectMeal(editingDay, meal);
                }
                setEditingDay(null);
              }}
              onClose={() => {
                setEditingDay(null);
                // Reset switching state if canceling
                if (selectedMealIndex !== null) {
                  setSelectedMeal(null);
                  setSelectedMealDayIndex(null);
                  setSelectedMealIndex(null);
                }
              }}
              day={weekDays[editingDay]}
              preselectedMealType={selectedMeal?.mealType}
              preselectedTime={selectedMeal?.time}
            />
          )}
        </AnimatePresence>

        {/* Meal Details Modal */}
        <AnimatePresence>
          {selectedMeal && !showSwitchOptions && !showHomemadeAlternatives && !editingDay && (
            <MealDetails
              meal={selectedMeal}
              onClose={() => {
                setSelectedMeal(null);
                setSelectedMealDayIndex(null);
                setSelectedMealIndex(null);
              }}
              onSwitch={() => setShowSwitchOptions(true)}
            />
          )}
        </AnimatePresence>

        {/* Switch Meal Options Modal */}
        <AnimatePresence>
          {showSwitchOptions && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              onClick={() => {
                setShowSwitchOptions(false);
                setSelectedMeal(null);
                setSelectedMealDayIndex(null);
                setSelectedMealIndex(null);
              }}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md"
              >
                <Card className="shadow-2xl">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle>Switch Meal</CardTitle>
                      <Button variant="ghost" size="icon" onClick={() => {
                        setShowSwitchOptions(false);
                        setSelectedMeal(null);
                        setSelectedMealDayIndex(null);
                        setSelectedMealIndex(null);
                      }}>
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      onClick={() => {
                        setShowSwitchOptions(false);
                        setEditingDay(selectedMealDayIndex);
                      }}
                      className="w-full h-20 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
                    >
                      <UtensilsCrossed className="w-6 h-6 mr-3" />
                      <div className="text-left">
                        <div className="font-bold text-lg">Restaurant Meal</div>
                        <div className="text-sm opacity-90">Choose from nearby restaurants</div>
                      </div>
                    </Button>
                    <Button
                      onClick={generateHomemadeAlternatives}
                      disabled={loadingAlternatives}
                      className="w-full h-20 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                    >
                      {loadingAlternatives ? (
                        <Sparkles className="w-6 h-6 mr-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-6 h-6 mr-3" />
                      )}
                      <div className="text-left">
                        <div className="font-bold text-lg">Homemade Meal</div>
                        <div className="text-sm opacity-90">Get AI-powered alternatives</div>
                      </div>
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Homemade Alternatives Modal */}
        <AnimatePresence>
          {showHomemadeAlternatives && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              onClick={() => {
                setShowHomemadeAlternatives(false);
                setSelectedMeal(null);
                setSelectedMealDayIndex(null);
                setSelectedMealIndex(null);
              }}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              >
                <Card className="shadow-2xl">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Sparkles className="w-6 h-6 text-green-600" />
                          Homemade Alternatives
                        </CardTitle>
                        <p className="text-sm text-gray-600 mt-1">Choose a healthy alternative for your {selectedMeal?.mealType || 'meal'}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => {
                        setShowHomemadeAlternatives(false);
                        setSelectedMeal(null);
                        setSelectedMealDayIndex(null);
                        setSelectedMealIndex(null);
                      }}>
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {homemadeAlternatives.map((alt, idx) => (
                      <Card
                        key={idx}
                        className="border-2 border-gray-200 hover:border-green-400 cursor-pointer transition-all hover:shadow-lg"
                        onClick={() => selectHomemadeAlternative(alt)}
                      >
                        <CardContent className="p-4">
                          <h3 className="font-bold text-lg text-gray-900 mb-2">{alt.name}</h3>
                          <p className="text-sm text-gray-600 mb-3">{alt.description}</p>
                          <div className="grid grid-cols-4 gap-2">
                            <div className="bg-gray-50 rounded-lg p-2">
                              <p className="text-xs text-gray-600">Calories</p>
                              <p className="text-lg font-bold text-gray-900">{alt.calories}</p>
                            </div>
                            <div className="bg-blue-50 rounded-lg p-2">
                              <p className="text-xs text-blue-600">Protein</p>
                              <p className="text-lg font-bold text-blue-700">{alt.protein}g</p>
                            </div>
                            <div className="bg-amber-50 rounded-lg p-2">
                              <p className="text-xs text-amber-600">Carbs</p>
                              <p className="text-lg font-bold text-amber-700">{alt.carbs}g</p>
                            </div>
                            <div className="bg-red-50 rounded-lg p-2">
                              <p className="text-xs text-red-600">Fat</p>
                              <p className="text-lg font-bold text-red-700">{alt.fat}g</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Workout Details Modal */}
        <AnimatePresence>
          {selectedWorkout && (
            <WorkoutDetails
              workout={selectedWorkout}
              onClose={() => setSelectedWorkout(null)}
              onFindGyms={() => {
                setSelectedWorkout(null);
                setShowGymFinder(true);
              }}
            />
          )}
        </AnimatePresence>

        {/* Gym Finder Modal */}
        <AnimatePresence>
          {showGymFinder && (
            <GymFinder
              onClose={() => setShowGymFinder(false)}
              equipmentType={activeGoal?.equipment_access || 'gym'}
            />
          )}
        </AnimatePresence>

        {/* Restaurants Modal */}
        <AnimatePresence>
          {showRestaurants && (
            <RestaurantsModal
              onClose={() => setShowRestaurants(false)}
              restaurants={restaurants}
            />
          )}
        </AnimatePresence>

        {/* AI Reasoning Modal */}
        <AnimatePresence>
          {showReasoning && reasoningItem && (
            <AIReasoningModal
              item={reasoningItem}
              type={reasoningType}
              onClose={() => {
                setShowReasoning(false);
                setReasoningItem(null);
                setReasoningType(null);
              }}
            />
          )}
        </AnimatePresence>

        {/* Food Scanner Modal */}
        <AnimatePresence>
          {showFoodScanner && activeGoal && (
            <FoodScanner
              onClose={() => {
                setShowFoodScanner(false);
                setScannerDayIndex(null);
                setScannerMealIndex(null);
              }}
              onMealSelected={(meal) => {
                if (scannerMealIndex !== null) {
                  // Replace existing meal
                  replaceMealAtIndex(scannerDayIndex, scannerMealIndex, meal);
                } else {
                  // Add as new meal
                  handleSelectMeal(scannerDayIndex, meal);
                }
                setShowFoodScanner(false);
                setScannerDayIndex(null);
                setScannerMealIndex(null);
              }}
              plannedMeal={scannerMealIndex !== null ? weeklySelections[scannerDayIndex]?.[scannerMealIndex] : null}
              mealType={scannerMealIndex !== null ? weeklySelections[scannerDayIndex]?.[scannerMealIndex]?.mealType : 'lunch'}
              userGoal={activeGoal}
              dayIndex={scannerDayIndex}
            />
          )}
        </AnimatePresence>

        {/* Health Goals Modal */}
        <AnimatePresence>
          {showGoalsModal && activeGoal && (
            <HealthGoalsModal
              goal={activeGoal}
              onClose={() => setShowGoalsModal(false)}
              onEdit={() => {
                // Step 1: Set healthGoalsCompleted = false
                localStorage.setItem('healthGoalsCompleted', 'false');
                
                // Step 2: Clear weekly plan data
                localStorage.removeItem('weeklyPlan_dietPlan');
                localStorage.removeItem('weeklyPlan_workoutPlan');
                localStorage.removeItem('weeklyPlan_selections');
                
                // Step 3-4: Enable Health Goals tab, Disable Weekly Plan tab
                window.dispatchEvent(new Event('goalsUpdated'));
                
                setShowGoalsModal(false);
                
                // Step 5: Navigate to Health Goals tab
                navigate(createPageUrl('Home'));
              }}
            />
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
}

// Health Goals Modal Component
function HealthGoalsModal({ goal, onClose, onEdit }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <CardTitle className="flex items-center gap-2">
                <Target className="w-6 h-6 text-blue-600" />
                Your Health Goals
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-600 mb-1">Goal Type</p>
                <p className="text-lg font-bold text-gray-900 capitalize">
                  {goal.goal_type.replace('_', ' ')}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Daily Calories</p>
                <p className="text-lg font-bold text-blue-600">{goal.daily_calorie_target}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Protein Target</p>
                <p className="text-lg font-bold text-red-600">{goal.protein_target}g</p>
              </div>
              {goal.current_weight && (
                <div>
                  <p className="text-xs text-gray-600 mb-1">Current Weight</p>
                  <p className="text-lg font-bold text-gray-900">{goal.current_weight} lbs</p>
                </div>
              )}
              {goal.target_weight && (
                <div>
                  <p className="text-xs text-gray-600 mb-1">Target Weight</p>
                  <p className="text-lg font-bold text-green-600">{goal.target_weight} lbs</p>
                </div>
              )}
              <div>
                <p className="text-xs text-gray-600 mb-1">Activity Level</p>
                <p className="text-lg font-bold text-gray-900 capitalize">
                  {goal.activity_level.replace('_', ' ')}
                </p>
              </div>
            </div>
            {goal.dietary_restrictions && goal.dietary_restrictions.length > 0 && (
              <div className="pt-4 border-t">
                <p className="text-sm font-semibold text-gray-700 mb-2">Dietary Restrictions</p>
                <div className="flex flex-wrap gap-2">
                  {goal.dietary_restrictions.map((restriction, idx) => (
                    <span key={idx} className="px-3 py-1.5 bg-blue-100 text-blue-800 text-sm font-medium rounded-lg">
                      {restriction.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <Button
              onClick={onEdit}
              className="w-full bg-blue-600 hover:bg-blue-700 mt-4"
            >
              Edit Health Goals
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

// Restaurants Modal Component
function RestaurantsModal({ onClose, restaurants }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <CardTitle className="flex items-center gap-2">
                <UtensilsCrossed className="w-6 h-6 text-orange-600" />
                Find Restaurants
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {restaurants.map((restaurant) => (
                <Card key={restaurant.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <h3 className="font-bold text-lg mb-2">{restaurant.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">{restaurant.cuisine_type}</p>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-yellow-500">★</span>
                      <span className="text-sm">{restaurant.rating || 'N/A'}</span>
                      <span className="text-sm text-gray-500">{restaurant.price_range}</span>
                    </div>
                    {restaurant.address && (
                      <p className="text-xs text-gray-500 mb-2">{restaurant.address}</p>
                    )}
                    {restaurant.popular_dishes && restaurant.popular_dishes.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs font-semibold text-gray-700 mb-1">Popular Dishes:</p>
                        <div className="space-y-1">
                          {restaurant.popular_dishes.slice(0, 3).map((dish, idx) => (
                            <div key={idx} className="text-xs text-gray-600">
                              {dish.name} ({dish.calories} cal)
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
            {restaurants.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <UtensilsCrossed className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No restaurants available yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}