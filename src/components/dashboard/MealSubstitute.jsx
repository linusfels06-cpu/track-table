import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, X, Loader2, Check } from 'lucide-react';

export default function MealSubstitute({ meal, goal, onSubstitute, onClose }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);

  const generateSubstitutes = async () => {
    setLoading(true);
    try {
      const prompt = `Given this meal: "${meal.meal_name}" from "${meal.restaurant_name || 'homemade'}" with ${meal.calories} calories, ${meal.protein}g protein, ${meal.carbs}g carbs, ${meal.fat}g fat.

Health goal: ${goal?.goal_type || 'maintenance'} with ${goal?.daily_calorie_target || 2000} daily calories.

Suggest 5 alternative meals (can be homemade or from common restaurants) that have similar calories (±50 cal) and better align with the health goal. Include nutritional info.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            alternatives: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  meal_name: { type: "string" },
                  restaurant_name: { type: "string" },
                  calories: { type: "number" },
                  protein: { type: "number" },
                  carbs: { type: "number" },
                  fat: { type: "number" },
                  reason: { type: "string" }
                }
              }
            }
          }
        }
      });

      setSuggestions(response.alternatives || []);
    } catch (error) {
      console.error('Error generating substitutes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubstitute = (suggestion) => {
    onSubstitute({
      ...meal,
      meal_name: suggestion.meal_name,
      restaurant_name: suggestion.restaurant_name,
      calories: suggestion.calories,
      protein: suggestion.protein,
      carbs: suggestion.carbs,
      fat: suggestion.fat,
    });
  };

  React.useEffect(() => {
    generateSubstitutes();
  }, []);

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
        className="w-full max-w-2xl max-h-[90vh] overflow-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-blue-600" />
                  Substitute Meal
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  Replacing: {meal.meal_name} ({meal.calories} cal)
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
                <p className="text-sm text-gray-600">Finding similar alternatives...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {suggestions.map((suggestion, idx) => (
                  <motion.button
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.05 }}
                    onClick={() => handleSubstitute(suggestion)}
                    className="w-full text-left p-4 rounded-lg border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{suggestion.meal_name}</h3>
                        <p className="text-sm text-gray-600">{suggestion.restaurant_name}</p>
                      </div>
                      <span className="text-sm font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded">
                        {suggestion.calories} cal
                      </span>
                    </div>
                    <div className="flex gap-3 text-xs text-gray-600 mb-2">
                      <span>P: {suggestion.protein}g</span>
                      <span>C: {suggestion.carbs}g</span>
                      <span>F: {suggestion.fat}g</span>
                    </div>
                    <p className="text-xs text-gray-500 italic">{suggestion.reason}</p>
                  </motion.button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}