import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, X } from 'lucide-react';
import { motion } from 'framer-motion';

const restaurantMeals = [
  { name: 'Burger', calories: 600, protein: 30, carbs: 45, fat: 25 },
  { name: 'Grilled Chicken Salad', calories: 350, protein: 40, carbs: 15, fat: 12 },
  { name: 'Pasta Alfredo', calories: 850, protein: 25, carbs: 80, fat: 40 },
  { name: 'Sushi Roll', calories: 250, protein: 10, carbs: 35, fat: 5 },
  { name: 'Pizza Slice', calories: 285, protein: 12, carbs: 36, fat: 11 },
  { name: 'Grilled Fish', calories: 280, protein: 35, carbs: 5, fat: 12 },
];

export default function MealForm({ onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    restaurant_name: '',
    meal_name: '',
    meal_type: 'lunch',
    date: new Date().toISOString().split('T')[0],
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    notes: '',
  });

  const [suggestedMeal, setSuggestedMeal] = useState(null);

  const handleSelectMeal = (meal) => {
    setSuggestedMeal(meal);
    setFormData(prev => ({
      ...prev,
      meal_name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'calories' || name === 'protein' || name === 'carbs' || name === 'fat' 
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.meal_name && formData.calories) {
      onSubmit(formData);
      setFormData({
        restaurant_name: '',
        meal_name: '',
        meal_type: 'lunch',
        date: new Date().toISOString().split('T')[0],
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        notes: '',
      });
      setSuggestedMeal(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Log a Meal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
          {/* Quick Select */}
          <div>
            <Label className="text-xs font-semibold text-gray-600 mb-2 block">Quick Select</Label>
            <div className="grid grid-cols-2 gap-2">
              {restaurantMeals.map(meal => (
                <button
                  key={meal.name}
                  type="button"
                  onClick={() => handleSelectMeal(meal)}
                  className={`text-xs p-2 rounded-lg border-2 transition ${
                    suggestedMeal?.name === meal.name
                      ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'
                  }`}
                >
                  {meal.name} ({meal.calories} cal)
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="meal_type">Meal Type</Label>
              <Select value={formData.meal_type} onValueChange={(value) => handleSelectChange('meal_type', value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                  <SelectItem value="snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="restaurant_name">Restaurant (Optional)</Label>
            <Input
              id="restaurant_name"
              name="restaurant_name"
              placeholder="e.g., Chipotle, Olive Garden"
              value={formData.restaurant_name}
              onChange={handleChange}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="meal_name">Dish Name *</Label>
            <Input
              id="meal_name"
              name="meal_name"
              placeholder="e.g., Grilled Salmon"
              value={formData.meal_name}
              onChange={handleChange}
              className="mt-1"
              required
            />
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <Label htmlFor="calories">Calories *</Label>
              <Input
                id="calories"
                name="calories"
                type="number"
                placeholder="0"
                value={formData.calories}
                onChange={handleChange}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="protein">Protein (g)</Label>
              <Input
                id="protein"
                name="protein"
                type="number"
                placeholder="0"
                value={formData.protein}
                onChange={handleChange}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="carbs">Carbs (g)</Label>
              <Input
                id="carbs"
                name="carbs"
                type="number"
                placeholder="0"
                value={formData.carbs}
                onChange={handleChange}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="fat">Fat (g)</Label>
              <Input
                id="fat"
                name="fat"
                type="number"
                placeholder="0"
                value={formData.fat}
                onChange={handleChange}
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="e.g., Extra cheese, dressing on the side..."
              value={formData.notes}
              onChange={handleChange}
              className="mt-1 h-20"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-amber-600 hover:bg-amber-700">
              Add Meal
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
    </motion.div>
  );
}