import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ChefHat } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';

export default function HomemadeMealForm({ onSubmit, onCancel }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [mealData, setMealData] = useState({
    meal_name: '',
    description: '',
    meal_type: 'snack',
    date: new Date().toISOString().split('T')[0],
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    notes: ''
  });

  const handleAnalyze = async () => {
    if (!mealData.description) {
      alert('Please describe what you ate');
      return;
    }

    setIsAnalyzing(true);
    try {
      const prompt = `You are a nutrition expert. Analyze this meal/snack description and estimate the nutritional content.

MEAL DESCRIPTION: ${mealData.description}

Provide accurate nutritional estimates including:
- A clear meal name
- Total calories
- Protein (grams)
- Carbohydrates (grams)
- Fat (grams)

Be realistic and detailed in your analysis.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            meal_name: { type: 'string' },
            calories: { type: 'number' },
            protein: { type: 'number' },
            carbs: { type: 'number' },
            fat: { type: 'number' }
          }
        }
      });

      setMealData(prev => ({
        ...prev,
        meal_name: response.meal_name || prev.meal_name,
        calories: response.calories || 0,
        protein: response.protein || 0,
        carbs: response.carbs || 0,
        fat: response.fat || 0
      }));
    } catch (error) {
      console.error('Error analyzing meal:', error);
      alert('Failed to analyze meal. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!mealData.meal_name || mealData.calories === 0) {
      alert('Please analyze your meal first or enter nutrition info manually');
      return;
    }
    onSubmit({
      ...mealData,
      restaurant_name: 'Homemade'
    });
  };

  const handleChange = (field, value) => {
    setMealData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="shadow-lg border-0">
        <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
          <CardTitle className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-green-600" />
            Log Homemade Meal / Snack
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={mealData.date}
                onChange={(e) => handleChange('date', e.target.value)}
                required
              />
            </div>

            <div>
              <Label>Meal Type</Label>
              <Select value={mealData.meal_type} onValueChange={(v) => handleChange('meal_type', v)}>
                <SelectTrigger>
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

            <div>
              <Label>What did you eat?</Label>
              <Textarea
                placeholder="E.g., 2 eggs, whole wheat toast with avocado, and a banana"
                value={mealData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="h-24"
                required
              />
              <Button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !mealData.description}
                className="mt-2 w-full bg-green-600 hover:bg-green-700"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  '✨ Analyze with AI'
                )}
              </Button>
            </div>

            {mealData.calories > 0 && (
              <div className="space-y-3 p-4 bg-green-50 rounded-lg border border-green-200">
                <div>
                  <Label>Meal Name</Label>
                  <Input
                    value={mealData.meal_name}
                    onChange={(e) => handleChange('meal_name', e.target.value)}
                    placeholder="E.g., Egg & Avocado Toast"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Calories</Label>
                    <Input
                      type="number"
                      value={mealData.calories}
                      onChange={(e) => handleChange('calories', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label>Protein (g)</Label>
                    <Input
                      type="number"
                      value={mealData.protein}
                      onChange={(e) => handleChange('protein', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label>Carbs (g)</Label>
                    <Input
                      type="number"
                      value={mealData.carbs}
                      onChange={(e) => handleChange('carbs', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label>Fat (g)</Label>
                    <Input
                      type="number"
                      value={mealData.fat}
                      onChange={(e) => handleChange('fat', Number(e.target.value))}
                    />
                  </div>
                </div>

                <div>
                  <Label>Notes (optional)</Label>
                  <Input
                    value={mealData.notes}
                    onChange={(e) => handleChange('notes', e.target.value)}
                    placeholder="Any additional notes..."
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-green-600 hover:bg-green-700">
                Add Meal
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}