import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Clock, UtensilsCrossed, Flame, ChefHat, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import RecipeDetails from './RecipeDetails';

export default function MealDetails({ meal, onClose, onSwitch }) {
  const [showRecipe, setShowRecipe] = useState(false);

  if (showRecipe && !meal.isRestaurant) {
    return <RecipeDetails meal={meal} onClose={onClose} />;
  }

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
        className="w-full max-w-lg"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{meal.dish}</CardTitle>
                <p className="text-gray-600 flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4" />
                  {meal.restaurant}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Time & Meal Type */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-gray-700">
                <Clock className="w-5 h-5 text-blue-600" />
                <span className="font-semibold">{meal.time}</span>
              </div>
              {meal.mealType && (
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-bold uppercase">
                  {meal.mealType}
                </span>
              )}
            </div>

            {/* Nutrition Info */}
            <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-lg p-4 border-2 border-orange-200">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-600" />
                Nutritional Information
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-gray-600">Calories</p>
                  <p className="text-2xl font-bold text-gray-900">{meal.calories}</p>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-gray-600">Protein</p>
                  <p className="text-2xl font-bold text-blue-600">{meal.protein}g</p>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-gray-600">Carbs</p>
                  <p className="text-2xl font-bold text-amber-600">{meal.carbs}g</p>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-gray-600">Fat</p>
                  <p className="text-2xl font-bold text-red-600">{meal.fat}g</p>
                </div>
              </div>
            </div>

            {/* Price */}
            {meal.price && (
              <div className="bg-green-50 rounded-lg p-4 border-2 border-green-200">
                <p className="text-sm text-gray-600 mb-1">Price</p>
                <p className="text-3xl font-bold text-green-700">${meal.price}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2">
              {!meal.isRestaurant && (
                <Button 
                  onClick={() => setShowRecipe(true)}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                >
                  <ChefHat className="w-5 h-5 mr-2" />
                  View Recipe
                </Button>
              )}
              {onSwitch && (
                <Button
                  onClick={onSwitch}
                  variant="outline"
                  className="w-full border-2 border-blue-500 text-blue-600 hover:bg-blue-50"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Switch Meal
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}