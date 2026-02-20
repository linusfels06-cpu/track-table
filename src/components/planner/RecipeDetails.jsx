import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { X, ChefHat, Loader2, Clock, Users } from 'lucide-react';

export default function RecipeDetails({ meal, onClose }) {
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchRecipe();
  }, [meal]);

  const fetchRecipe = async () => {
    setLoading(true);
    try {
      const foodsText = meal.foods?.join(', ') || meal.meal_type;
      
      const prompt = `Create a detailed recipe for this homemade meal: ${foodsText}

Target nutritional values:
- Calories: ${meal.calories} cal
- Protein: ${meal.protein}g
- Carbs: ${meal.carbs || 'N/A'}
- Fat: ${meal.fat || 'N/A'}

Provide:
1. Exact ingredients with measurements
2. Clear step-by-step cooking instructions
3. All cooking equipment/materials needed
4. Prep time and cook time
5. Number of servings

Make it practical and easy to follow for home cooking.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            recipe_name: { type: 'string' },
            servings: { type: 'number' },
            prep_time_minutes: { type: 'number' },
            cook_time_minutes: { type: 'number' },
            ingredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  item: { type: 'string' },
                  amount: { type: 'string' }
                }
              }
            },
            cooking_equipment: {
              type: 'array',
              items: { type: 'string' }
            },
            instructions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  step: { type: 'number' },
                  instruction: { type: 'string' }
                }
              }
            },
            tips: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        }
      });

      setRecipe(response);
    } catch (error) {
      console.error('Error fetching recipe:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] overflow-auto my-8"
      >
        <Card className="shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="flex items-center gap-2 text-2xl">
                  <ChefHat className="w-6 h-6 text-green-600" />
                  {loading ? 'Loading Recipe...' : recipe?.recipe_name || meal.meal_type}
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  {meal.calories} cal • {meal.protein}g protein
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-10 h-10 text-green-600 animate-spin mb-3" />
                <p className="text-sm text-gray-600">Preparing your recipe...</p>
              </div>
            ) : recipe ? (
              <>
                {/* Recipe Info */}
                <div className="flex gap-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-xs text-gray-600">Prep Time</p>
                      <p className="font-semibold text-gray-900">{recipe.prep_time_minutes} min</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-xs text-gray-600">Cook Time</p>
                      <p className="font-semibold text-gray-900">{recipe.cook_time_minutes} min</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-xs text-gray-600">Servings</p>
                      <p className="font-semibold text-gray-900">{recipe.servings}</p>
                    </div>
                  </div>
                </div>

                {/* Cooking Equipment */}
                {recipe.cooking_equipment && recipe.cooking_equipment.length > 0 && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                      🍳 Cooking Equipment Needed
                    </h3>
                    <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                      <div className="flex flex-wrap gap-2">
                        {recipe.cooking_equipment.map((equipment, idx) => (
                          <span
                            key={idx}
                            className="bg-white px-3 py-1.5 rounded-full text-sm text-gray-700 border border-orange-300"
                          >
                            {equipment}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Ingredients */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    🥗 Ingredients
                  </h3>
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <ul className="space-y-2">
                      {recipe.ingredients?.map((ingredient, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-gray-700">
                          <span className="text-green-600 font-bold mt-0.5">•</span>
                          <span className="flex-1">
                            <span className="font-semibold">{ingredient.amount}</span> {ingredient.item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Instructions */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    📋 Cooking Instructions
                  </h3>
                  <div className="space-y-3">
                    {recipe.instructions?.map((instruction) => (
                      <motion.div
                        key={instruction.step}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: instruction.step * 0.05 }}
                        className="flex gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 transition"
                      >
                        <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                          {instruction.step}
                        </div>
                        <p className="text-gray-700 leading-relaxed pt-1">{instruction.instruction}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Tips */}
                {recipe.tips && recipe.tips.length > 0 && (
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border-2 border-purple-200">
                    <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                      💡 Pro Tips
                    </h3>
                    <ul className="space-y-2">
                      {recipe.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                          <span className="text-purple-600 font-bold">✓</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <p className="text-center text-gray-500">No recipe available</p>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}