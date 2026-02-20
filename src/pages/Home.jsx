import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Target, Plus, CheckCircle, Edit2, Sparkles, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, addMonths } from 'date-fns';
import { Slider } from '@/components/ui/slider';
import { createPageUrl } from '@/utils';
import confetti from 'canvas-confetti';

export default function Home() {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [formData, setFormData] = useState({
    goal_type: 'maintenance',
    daily_calorie_target: 2000,
    protein_target: 150,
    activity_level: 'moderate',
    target_weight: '',
    current_weight: '',
    age: '',
    gender: 'male',
    deadline_date: '',
    dietary_restrictions: [],
    available_workout_days: 3,
    workout_duration: 45,
    equipment_access: 'gym',
  });
  const [otherDietaryRestrictions, setOtherDietaryRestrictions] = useState([]);
  const [otherInputValue, setOtherInputValue] = useState('');
  const [recommendations, setRecommendations] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  const queryClient = useQueryClient();

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.HealthGoal.list(),
  });

  const createGoalMutation = useMutation({
    mutationFn: (goalData) => base44.entities.HealthGoal.create({ ...goalData, is_active: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowForm(false);
      resetForm();
      
      // Step 1: Save complete (done by mutation)
      // Step 2: Set healthGoalsCompleted = true
      localStorage.setItem('healthGoalsCompleted', 'true');
      
      // Step 3-4: Trigger navigation update (enables Weekly Plan, disables Health Goals)
      window.dispatchEvent(new Event('goalsUpdated'));
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      
      // Step 5: Navigate to Weekly Plan tab
      setTimeout(() => {
        window.location.href = createPageUrl('WeeklyPlan');
      }, 1000);
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.HealthGoal.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setEditingGoal(null);
      setShowForm(false);
      resetForm();
      
      // Step 1: Save updated health goals (done by mutation)
      // Step 2: Set healthGoalsCompleted = true
      localStorage.setItem('healthGoalsCompleted', 'true');
      
      // Clear weekly plan data
      localStorage.removeItem('weeklyPlan_dietPlan');
      localStorage.removeItem('weeklyPlan_workoutPlan');
      localStorage.removeItem('weeklyPlan_selections');
      
      // Step 3-4: Trigger navigation update (disables Health Goals, enables Weekly Plan)
      window.dispatchEvent(new Event('goalsUpdated'));
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      
      // Step 5: Navigate to Weekly Plan tab
      setTimeout(() => {
        window.location.href = createPageUrl('WeeklyPlan');
      }, 1000);
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: (id) => base44.entities.HealthGoal.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setEditingGoal(null);
      setShowForm(false);
      resetForm();
      // Clear weekly plan data
      localStorage.removeItem('weeklyPlan_dietPlan');
      localStorage.removeItem('weeklyPlan_workoutPlan');
      localStorage.removeItem('weeklyPlan_selections');
      // Trigger navigation update
      window.dispatchEvent(new Event('goalsUpdated'));
    },
  });

  const resetForm = () => {
    setFormData({
      goal_type: 'maintenance',
      daily_calorie_target: 2000,
      protein_target: 150,
      activity_level: 'moderate',
      target_weight: '',
      current_weight: '',
      age: '',
      gender: 'male',
      deadline_date: '',
      dietary_restrictions: [],
      available_workout_days: 3,
      workout_duration: 45,
      equipment_access: 'gym',
    });
    setOtherDietaryRestrictions([]);
    setOtherInputValue('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: ['daily_calorie_target', 'protein_target', 'target_weight', 'current_weight', 'age', 'available_workout_days', 'workout_duration'].includes(name)
        ? parseFloat(value) || ''
        : value
    }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateRecommendations = async () => {
    if (!formData.current_weight || !formData.target_weight || !formData.goal_type || !formData.activity_level) {
      setRecommendations(null);
      return;
    }

    setLoadingRecommendations(true);
    try {
      const prompt = `Calculate recommended daily calories and protein targets for:
- Current weight: ${formData.current_weight} lbs
- Target weight: ${formData.target_weight} lbs
- Age: ${formData.age || 'not specified'}
- Gender: ${formData.gender || 'not specified'}
- Goal: ${formData.goal_type}
- Activity level: ${formData.activity_level}
- Dietary restrictions: ${formData.dietary_restrictions.length > 0 ? formData.dietary_restrictions.join(', ') : 'none'}

Provide scientifically-backed recommendations based on standard nutrition formulas, considering any dietary restrictions.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            daily_calories: { type: 'number' },
            protein_grams: { type: 'number' },
            explanation: { type: 'string' }
          }
        }
      });

      setRecommendations(response);
      setFormData(prev => ({
        ...prev,
        daily_calorie_target: response.daily_calories,
        protein_target: response.protein_grams
      }));
    } catch (error) {
      console.error('Error calculating recommendations:', error);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  useEffect(() => {
    if (formData.current_weight && formData.target_weight && formData.goal_type && formData.activity_level) {
      const debounce = setTimeout(() => {
        calculateRecommendations();
      }, 500);
      return () => clearTimeout(debounce);
    } else {
      setRecommendations(null);
    }
  }, [formData.current_weight, formData.target_weight, formData.goal_type, formData.activity_level, formData.age, formData.gender]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const allRestrictions = [...formData.dietary_restrictions, ...otherDietaryRestrictions];
    
    // Map equipment_access string to array
    const equipmentMap = {
      'gym': ['full_gym_access', 'barbell', 'dumbbells', 'bench', 'squat_rack', 'cardio_machines'],
      'home': ['dumbbells', 'resistance_bands', 'yoga_mat'],
      'bodyweight': ['bodyweight_only', 'yoga_mat']
    };
    
    // Map equipment_access to workout_location
    const locationMap = {
      'gym': 'gym',
      'home': 'home',
      'bodyweight': 'home'
    };
    
    const finalData = { 
      ...formData, 
      dietary_restrictions: allRestrictions,
      equipment_access: equipmentMap[formData.equipment_access] || ['bodyweight_only'],
      workout_location: locationMap[formData.equipment_access] || 'home'
    };
    
    if (editingGoal) {
      updateGoalMutation.mutate({ id: editingGoal.id, data: finalData });
    } else {
      createGoalMutation.mutate(finalData);
    }
  };

  const addOtherRestriction = () => {
    if (otherInputValue.trim()) {
      setOtherDietaryRestrictions(prev => [...prev, otherInputValue.trim()]);
      setOtherInputValue('');
    }
  };

  const removeOtherRestriction = (restriction) => {
    setOtherDietaryRestrictions(prev => prev.filter(r => r !== restriction));
  };

  const resolveEquipmentAccess = (val) => {
    if (!val) return 'gym';
    if (typeof val === 'string') return val;
    if (Array.isArray(val)) {
      if (val.includes('full_gym_access')) return 'gym';
      if (val.includes('bodyweight_only')) return 'bodyweight';
      return 'home';
    }
    return 'gym';
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    const restrictions = goal.dietary_restrictions || [];
    const standardRestrictions = restrictions.filter(r => dietaryOptions.some(opt => opt.value === r));
    const otherRestrictions = restrictions.filter(r => !dietaryOptions.some(opt => opt.value === r));

    setFormData({
      goal_type: goal.goal_type,
      daily_calorie_target: goal.daily_calorie_target,
      protein_target: goal.protein_target,
      activity_level: goal.activity_level,
      target_weight: goal.target_weight || '',
      current_weight: goal.current_weight || '',
      age: goal.age || '',
      gender: goal.gender || 'male',
      deadline_date: goal.deadline_date || '',
      dietary_restrictions: standardRestrictions,
      available_workout_days: goal.available_workout_days || 3,
      workout_duration: goal.workout_duration || 45,
      equipment_access: resolveEquipmentAccess(goal.equipment_access),
    });
    setOtherDietaryRestrictions(otherRestrictions);
    setShowForm(true);
  };

  const toggleDietaryRestriction = (restriction) => {
    setFormData(prev => ({
      ...prev,
      dietary_restrictions: prev.dietary_restrictions.includes(restriction)
        ? prev.dietary_restrictions.filter(r => r !== restriction)
        : [...prev.dietary_restrictions, restriction]
    }));
  };

  const dietaryOptions = [
    { value: 'vegetarian', label: 'Vegetarian' },
    { value: 'vegan', label: 'Vegan' },
    { value: 'pescatarian', label: 'Pescatarian' },
    { value: 'gluten_free', label: 'Gluten-Free' },
    { value: 'dairy_free', label: 'Dairy-Free' },
    { value: 'nut_free', label: 'Nut-Free' },
    { value: 'shellfish_allergy', label: 'Shellfish Allergy' },
    { value: 'egg_free', label: 'Egg-Free' },
    { value: 'soy_free', label: 'Soy-Free' },
    { value: 'kosher', label: 'Kosher' },
    { value: 'halal', label: 'Halal' },
    { value: 'low_carb', label: 'Low-Carb' },
    { value: 'keto', label: 'Keto' },
    { value: 'paleo', label: 'Paleo' },
    { value: 'low_sodium', label: 'Low-Sodium' },
    { value: 'diabetic_friendly', label: 'Diabetic-Friendly' },
    { value: 'lactose_intolerant', label: 'Lactose Intolerant' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2 flex items-center gap-2 md:gap-3">
            <Target className="w-6 h-6 md:w-8 md:h-8 text-blue-600" />
            Eating Goals
          </h1>
          <p className="text-sm md:text-base text-gray-600">Define your nutrition targets</p>
        </div>

        {/* Current Goals */}
        <AnimatePresence>
          {goals.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4 mb-8"
            >
              <h2 className="text-lg font-semibold text-gray-900">Your Goals</h2>
              {goals.map((goal, index) => (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                >
                  <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 p-4 md:p-6">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6 mb-4">
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Goal Type</p>
                    <p className="text-sm md:text-lg font-bold text-gray-900 capitalize">
                      {goal.goal_type.replace('_', ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Daily Calories</p>
                    <p className="text-sm md:text-lg font-bold text-blue-600">{goal.daily_calorie_target}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Protein Target</p>
                    <p className="text-sm md:text-lg font-bold text-red-600">{goal.protein_target}g</p>
                  </div>
                  {goal.age && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Age</p>
                      <p className="text-sm md:text-lg font-bold text-gray-900">{goal.age} years</p>
                    </div>
                  )}
                  {goal.gender && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Gender</p>
                      <p className="text-sm font-semibold text-gray-900 capitalize">{goal.gender}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Activity Level</p>
                    <p className="text-sm font-semibold text-gray-900 capitalize">
                      {goal.activity_level.replace('_', ' ')}
                    </p>
                  </div>
                  {goal.current_weight && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Current Weight</p>
                      <p className="text-sm md:text-lg font-bold text-gray-900">{goal.current_weight} lbs</p>
                    </div>
                  )}
                  {goal.target_weight && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Target Weight</p>
                      <p className="text-sm md:text-lg font-bold text-green-600">{goal.target_weight} lbs</p>
                    </div>
                  )}
                  {goal.deadline_date && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Deadline</p>
                      <p className="text-sm md:text-lg font-bold text-purple-600">{format(new Date(goal.deadline_date), 'MMM d, yyyy')}</p>
                    </div>
                  )}
                  </div>
                  {goal.dietary_restrictions && goal.dietary_restrictions.length > 0 && (
                    <div className="mt-4 md:mt-6 pt-4 md:pt-6 border-t border-gray-200">
                      <p className="text-sm font-semibold text-gray-700 mb-2 md:mb-3">Dietary Restrictions</p>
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
                      onClick={() => handleEdit(goal)}
                      className="w-full mt-4 md:mt-6 bg-blue-600 hover:bg-blue-700 h-10 md:h-11 text-sm md:text-base font-semibold"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit Goal
                    </Button>
                  </div>
              </motion.div>
            ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="shadow-lg border-0">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <Plus className="w-5 h-5" />
                {editingGoal ? 'Update Goal' : 'Create New Goal'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
                <div>
                  <Label htmlFor="goal_type">Goal Type</Label>
                  <Select value={formData.goal_type} onValueChange={(value) => handleSelectChange('goal_type', value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weight_loss">Weight Loss</SelectItem>
                      <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="endurance">Endurance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="activity_level">Activity Level</Label>
                  <Select value={formData.activity_level} onValueChange={(value) => handleSelectChange('activity_level', value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sedentary">Sedentary</SelectItem>
                      <SelectItem value="light">Light Activity</SelectItem>
                      <SelectItem value="moderate">Moderate Activity</SelectItem>
                      <SelectItem value="very_active">Very Active</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      name="age"
                      type="number"
                      placeholder="Enter your age"
                      value={formData.age}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={formData.gender} onValueChange={(value) => handleSelectChange('gender', value)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="current_weight">Current Weight (lbs)</Label>
                    <Input
                      id="current_weight"
                      name="current_weight"
                      type="number"
                      placeholder="Enter current weight"
                      value={formData.current_weight}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="target_weight">Target Weight (lbs)</Label>
                    <Input
                      id="target_weight"
                      name="target_weight"
                      type="number"
                      placeholder="Enter target weight"
                      value={formData.target_weight}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="available_workout_days">Workout Days/Week</Label>
                    <Input
                      id="available_workout_days"
                      name="available_workout_days"
                      type="number"
                      min="1"
                      max="7"
                      placeholder="e.g., 3"
                      value={formData.available_workout_days}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="workout_duration">Duration (mins)</Label>
                    <Input
                      id="workout_duration"
                      name="workout_duration"
                      type="number"
                      placeholder="e.g., 45"
                      value={formData.workout_duration}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="equipment_access">Equipment Access</Label>
                  <Select value={formData.equipment_access} onValueChange={(value) => handleSelectChange('equipment_access', value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gym">Full Gym</SelectItem>
                      <SelectItem value="home">Home Equipment (Dumbbells, Bands)</SelectItem>
                      <SelectItem value="bodyweight">Bodyweight Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Goal Deadline</Label>
                  <p className="text-xs text-gray-500 mt-1 mb-3">How long do you want to complete Track&Table dieting?</p>
                  <div className="relative mt-2">
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 pointer-events-none flex z-10">
                      {Array.from({ length: 11 }, (_, i) => {
                        const monthPosition = ((i + 1) / 12) * 100;
                        const sliderValue = formData.deadline_date ? Math.round((new Date(formData.deadline_date) - new Date()) / (1000 * 60 * 60 * 24)) : 0;
                        const monthDays = (i + 1) * (365 / 12);
                        const isPassed = sliderValue >= monthDays;
                        return (
                          <div 
                            key={i} 
                            className={`h-5 transition-all ${isPassed ? 'w-1 bg-black rounded-sm' : 'w-0.5 bg-gray-400'}`}
                            style={{ position: 'absolute', left: `${monthPosition}%`, transform: 'translate(-50%, -50%)', top: '50%' }} 
                          />
                        );
                      })}
                    </div>
                    <Slider
                      value={[formData.deadline_date ? Math.round((new Date(formData.deadline_date) - new Date()) / (1000 * 60 * 60 * 24)) : 0]}
                      onValueChange={(value) => {
                        const deadlineDate = new Date();
                        deadlineDate.setDate(deadlineDate.getDate() + value[0]);
                        setFormData(prev => ({
                          ...prev,
                          deadline_date: format(deadlineDate, 'yyyy-MM-dd')
                        }));
                      }}
                      max={365}
                      step={1}
                      className="[&_[role=slider]]:bg-purple-600 [&_[role=slider]]:border-purple-600 [&_.bg-primary]:bg-purple-600"
                    />
                  </div>
                  {formData.deadline_date && (
                    <div className="mt-3 text-center space-y-1">
                      <p className="text-xs text-gray-600">
                        {(() => {
                          const months = Math.round((new Date(formData.deadline_date) - new Date()) / (1000 * 60 * 60 * 24 * 30.44));
                          return months === 12 ? '1 year from now' : `${months} months from now`;
                        })()}
                      </p>
                      <p className="text-sm font-semibold text-purple-600">
                        Target Date: {format(new Date(formData.deadline_date), 'MMMM d, yyyy')}
                      </p>
                    </div>
                  )}
                </div>

{/* Dietary Restrictions */}
                <div>
                  <Label>Dietary Restrictions</Label>
                  <div className="mt-2 border rounded-lg p-3 md:p-4 max-h-48 overflow-y-auto">
                    <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-2">
                      {dietaryOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => toggleDietaryRestriction(option.value)}
                          className={`px-2 md:px-3 py-2 rounded-lg text-xs md:text-sm font-medium transition-all ${
                            formData.dietary_restrictions.includes(option.value)
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3">
                    <Label htmlFor="other_dietary">Other Allergies/Restrictions</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        id="other_dietary"
                        type="text"
                        placeholder="e.g., Pineapple allergy"
                        value={otherInputValue}
                        onChange={(e) => setOtherInputValue(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addOtherRestriction();
                          }
                        }}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        onClick={addOtherRestriction}
                        variant="outline"
                        className="px-4"
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                  {(formData.dietary_restrictions.length > 0 || otherDietaryRestrictions.length > 0) && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {formData.dietary_restrictions.map((restriction, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full"
                        >
                          {dietaryOptions.find(o => o.value === restriction)?.label}
                          <button
                            type="button"
                            onClick={() => toggleDietaryRestriction(restriction)}
                            className="hover:text-blue-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      {otherDietaryRestrictions.map((restriction, idx) => (
                        <span
                          key={`other-${idx}`}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-800 text-xs font-semibold rounded-full"
                        >
                          {restriction}
                          <button
                            type="button"
                            onClick={() => removeOtherRestriction(restriction)}
                            className="hover:text-purple-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recommendations */}
                <AnimatePresence>
                  {loadingRecommendations && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4"
                    >
                      <div className="flex items-center gap-2 text-blue-600">
                        <Sparkles className="w-5 h-5 animate-pulse" />
                        <p className="text-sm font-semibold">Calculating recommendations...</p>
                      </div>
                    </motion.div>
                  )}
                  {recommendations && !loadingRecommendations && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-green-50 border-2 border-green-200 rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2 text-green-700">
                        <Sparkles className="w-5 h-5" />
                        <p className="text-sm font-bold">Recommended Targets</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white rounded-lg p-2 md:p-3">
                          <p className="text-xs text-gray-600 mb-1">Daily Calories</p>
                          <p className="text-xl md:text-2xl font-bold text-blue-600">{recommendations.daily_calories}</p>
                        </div>
                        <div className="bg-white rounded-lg p-2 md:p-3">
                          <p className="text-xs text-gray-600 mb-1">Protein Target</p>
                          <p className="text-xl md:text-2xl font-bold text-red-600">{recommendations.protein_grams}g</p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-700 leading-relaxed bg-white p-3 rounded-lg">
                        {recommendations.explanation}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-2 pt-4">
                  {editingGoal && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this goal?')) {
                          deleteGoalMutation.mutate(editingGoal.id);
                        }
                      }}
                      className="w-full"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Goal
                    </Button>
                  )}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setEditingGoal(null);
                        resetForm();
                      }}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                      {editingGoal ? 'Update Goal' : 'Create Goal'}
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 h-11 md:h-12 text-sm md:text-base font-semibold"
          >
            <Plus className="w-4 h-4 md:w-5 md:h-5 mr-2" />
            {goals.length > 0 ? 'Add Another Goal' : 'Create Your First Goal'}
          </Button>
        )}
      </div>
    </motion.div>
  );
}