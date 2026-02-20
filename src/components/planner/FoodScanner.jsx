import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Camera, Upload, Loader2, AlertTriangle, CheckCircle, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function FoodScanner({ onClose, onMealSelected, plannedMeal, mealType, userGoal, dayIndex }) {
  const [scanning, setScanning] = useState(false);
  const [image, setImage] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleImageSelect = async (file) => {
    if (!file) return;

    setScanning(true);
    setError(null);
    setScanResult(null);

    try {
      // Upload the image
      const uploadResponse = await base44.integrations.Core.UploadFile({ file });
      const uploadedImageUrl = uploadResponse.file_url;
      
      setImage(file);
      setImageUrl(uploadedImageUrl);

      // Analyze the food with AI
      const allergiesStr = userGoal.allergies?.length > 0 
        ? `⚠️ CRITICAL - USER ALLERGIES (MUST EXCLUDE): ${userGoal.allergies.join(', ')}`
        : '';
      
      const dietaryStr = userGoal.dietary_restrictions?.length > 0
        ? `DIETARY RESTRICTIONS: ${userGoal.dietary_restrictions.join(', ')}`
        : '';
      
      const foodExclusionsStr = userGoal.food_exclusions?.length > 0
        ? `FOOD EXCLUSIONS: ${userGoal.food_exclusions.join(', ')}`
        : '';

      const prompt = `Analyze this food image and create a meal suggestion that matches the planned meal's nutritional profile.

=== IMAGE ANALYSIS TASK ===
1. Identify all food items in the image
2. Estimate portion sizes (small/medium/large or approximate quantities)
3. Detect any obvious allergens or restricted ingredients
4. Calculate total nutritional values

=== USER CONSTRAINTS (CRITICAL) ===
${allergiesStr}
${dietaryStr}
${foodExclusionsStr}

⚠️ If ANY detected food violates constraints, flag it clearly and DO NOT include it in the meal suggestion.

=== ORIGINAL PLANNED MEAL ===
${plannedMeal ? `
- Meal: ${plannedMeal.dish}
- Calories: ${plannedMeal.calories}
- Protein: ${plannedMeal.protein}g
- Carbs: ${plannedMeal.carbs}g
- Fat: ${plannedMeal.fat}g
- Type: ${mealType}
` : `
- Type: ${mealType}
- Target: ~${Math.round(userGoal.daily_calorie_target / 4)} calories
- Protein: ~${Math.round(userGoal.protein_target / 4)}g
`}

=== TARGET NUTRITION ===
- Daily calorie target: ${userGoal.daily_calorie_target}
- Daily protein target: ${userGoal.protein_target}g
- Goal: ${userGoal.goal_type}

=== TASK ===
Create a meal suggestion using the scanned food that:
1. Matches the original meal's nutritional profile (±15% variance acceptable)
2. Respects all user constraints
3. Uses the identified food items
4. Preserves protein targets when possible

Provide:
- List of detected foods with quantities
- Any constraint violations
- Suggested meal composition
- Complete nutritional breakdown
- AI reasoning explaining the match`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        file_urls: [uploadedImageUrl],
        add_context_from_internet: false,
        response_json_schema: {
          type: 'object',
          properties: {
            detected_foods: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  quantity: { type: 'string' },
                  portion_type: { type: 'string' }
                }
              }
            },
            constraint_violations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  food: { type: 'string' },
                  violation_type: { type: 'string' },
                  severity: { type: 'string' }
                }
              }
            },
            suggested_meal: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                ingredients: { type: 'array', items: { type: 'string' } },
                calories: { type: 'number' },
                protein: { type: 'number' },
                carbs: { type: 'number' },
                fat: { type: 'number' },
                preparation_notes: { type: 'string' }
              }
            },
            nutritional_comparison: {
              type: 'object',
              properties: {
                calorie_variance: { type: 'number' },
                protein_variance: { type: 'number' },
                match_quality: { type: 'string' }
              }
            },
            ai_reasoning: { type: 'string' },
            safe_to_proceed: { type: 'boolean' }
          }
        }
      });

      setScanResult(response);
    } catch (error) {
      console.error('Error scanning food:', error);
      setError('Failed to analyze the image. Please try again with a clearer photo.');
    } finally {
      setScanning(false);
    }
  };

  const handleAcceptMeal = () => {
    if (!scanResult?.suggested_meal) return;

    const newMeal = {
      dish: scanResult.suggested_meal.name,
      restaurant: 'Scanned from Image',
      calories: scanResult.suggested_meal.calories,
      protein: scanResult.suggested_meal.protein,
      carbs: scanResult.suggested_meal.carbs,
      fat: scanResult.suggested_meal.fat,
      time: plannedMeal?.time || '12:00 PM',
      isRestaurant: false,
      mealType: mealType,
      ai_reasoning: scanResult.ai_reasoning,
      notes: `Adjusted using food scan. Original: ${plannedMeal?.dish || 'None'}. ${scanResult.suggested_meal.preparation_notes || ''}`,
      scanned_image_url: imageUrl
    };

    onMealSelected(newMeal);
    onClose();
  };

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
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="w-6 h-6 text-blue-600" />
                  Scan Your Food
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  Take a photo or upload an image of your meal for {mealType}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Upload Options */}
            {!image && !scanning && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-32 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                >
                  <div className="text-center">
                    <Camera className="w-10 h-10 mx-auto mb-2" />
                    <div className="font-bold text-lg">Take Photo</div>
                    <div className="text-sm opacity-90">Use your camera</div>
                  </div>
                </Button>
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="h-32 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  <div className="text-center">
                    <Upload className="w-10 h-10 mx-auto mb-2" />
                    <div className="font-bold text-lg">Upload Photo</div>
                    <div className="text-sm opacity-90">From your device</div>
                  </div>
                </Button>
              </div>
            )}

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleImageSelect(e.target.files[0])}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleImageSelect(e.target.files[0])}
              className="hidden"
            />

            {/* Scanning State */}
            {scanning && (
              <div className="bg-blue-50 rounded-lg p-8 text-center border-2 border-blue-200">
                <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-spin" />
                <p className="text-lg font-semibold text-gray-900 mb-2">Analyzing your food...</p>
                <p className="text-sm text-gray-600">Our AI is identifying ingredients and calculating nutrition</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="bg-red-50 rounded-lg p-4 border-2 border-red-200">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertTriangle className="w-5 h-5" />
                  <p className="font-semibold">{error}</p>
                </div>
                <Button
                  onClick={() => {
                    setError(null);
                    setImage(null);
                    setImageUrl(null);
                    setScanResult(null);
                  }}
                  className="mt-3"
                  variant="outline"
                >
                  Try Again
                </Button>
              </div>
            )}

            {/* Scan Result */}
            {scanResult && (
              <div className="space-y-4">
                {/* Image Preview */}
                {imageUrl && (
                  <div className="rounded-lg overflow-hidden border-2 border-gray-200">
                    <img src={imageUrl} alt="Scanned food" className="w-full h-48 object-cover" />
                  </div>
                )}

                {/* Detected Foods */}
                <div className="bg-white rounded-lg p-4 border-2 border-gray-200">
                  <h3 className="font-semibold text-gray-900 mb-2">Detected Foods</h3>
                  <div className="space-y-1">
                    {scanResult.detected_foods?.map((food, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="font-medium">{food.name}</span>
                        <span className="text-gray-600">({food.quantity})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Constraint Violations */}
                {scanResult.constraint_violations?.length > 0 && (
                  <div className="bg-red-50 rounded-lg p-4 border-2 border-red-300">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      <h3 className="font-semibold text-red-900">Constraint Violations Detected</h3>
                    </div>
                    <div className="space-y-2">
                      {scanResult.constraint_violations.map((violation, idx) => (
                        <div key={idx} className="text-sm">
                          <span className="font-medium text-red-800">{violation.food}</span>
                          <span className="text-red-700"> - {violation.violation_type}</span>
                          {violation.severity === 'critical' && (
                            <span className="ml-2 px-2 py-0.5 bg-red-600 text-white text-xs rounded-full">
                              ALLERGEN
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Suggested Meal */}
                {scanResult.safe_to_proceed && scanResult.suggested_meal && (
                  <>
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-200">
                      <h3 className="font-bold text-lg text-gray-900 mb-3">{scanResult.suggested_meal.name}</h3>
                      <div className="grid grid-cols-4 gap-3 mb-3">
                        <div className="bg-white rounded-lg p-2">
                          <p className="text-xs text-gray-600">Calories</p>
                          <p className="text-lg font-bold text-gray-900">{scanResult.suggested_meal.calories}</p>
                        </div>
                        <div className="bg-white rounded-lg p-2">
                          <p className="text-xs text-gray-600">Protein</p>
                          <p className="text-lg font-bold text-blue-600">{scanResult.suggested_meal.protein}g</p>
                        </div>
                        <div className="bg-white rounded-lg p-2">
                          <p className="text-xs text-gray-600">Carbs</p>
                          <p className="text-lg font-bold text-amber-600">{scanResult.suggested_meal.carbs}g</p>
                        </div>
                        <div className="bg-white rounded-lg p-2">
                          <p className="text-xs text-gray-600">Fat</p>
                          <p className="text-lg font-bold text-red-600">{scanResult.suggested_meal.fat}g</p>
                        </div>
                      </div>
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs font-semibold text-gray-700 mb-1">Ingredients</p>
                        <p className="text-sm text-gray-600">{scanResult.suggested_meal.ingredients?.join(', ')}</p>
                      </div>
                    </div>

                    {/* Nutritional Comparison */}
                    {scanResult.nutritional_comparison && plannedMeal && (
                      <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
                        <h4 className="font-semibold text-gray-900 mb-2">Comparison to Planned Meal</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-700">Calorie Match:</span>
                            <span className="font-semibold">{scanResult.nutritional_comparison.calorie_variance > 0 ? '+' : ''}{scanResult.nutritional_comparison.calorie_variance}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-700">Protein Match:</span>
                            <span className="font-semibold">{scanResult.nutritional_comparison.protein_variance > 0 ? '+' : ''}{scanResult.nutritional_comparison.protein_variance}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-700">Match Quality:</span>
                            <span className="font-semibold capitalize">{scanResult.nutritional_comparison.match_quality}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* AI Reasoning */}
                    <div className="bg-purple-50 rounded-lg p-4 border-2 border-purple-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-5 h-5 text-purple-600" />
                        <h4 className="font-semibold text-gray-900">AI Reasoning</h4>
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                        {scanResult.ai_reasoning}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <Button
                        onClick={handleAcceptMeal}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Use This Meal
                      </Button>
                      <Button
                        onClick={() => {
                          setImage(null);
                          setImageUrl(null);
                          setScanResult(null);
                        }}
                        variant="outline"
                        className="flex-1"
                      >
                        Scan Again
                      </Button>
                    </div>
                  </>
                )}

                {/* Unsafe to Proceed */}
                {!scanResult.safe_to_proceed && (
                  <div className="bg-red-50 rounded-lg p-4 border-2 border-red-300">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      <h3 className="font-semibold text-red-900">Cannot Create Meal</h3>
                    </div>
                    <p className="text-sm text-red-800 mb-4">
                      The scanned food contains items that violate your dietary constraints. Please try scanning different food items.
                    </p>
                    <Button
                      onClick={() => {
                        setImage(null);
                        setImageUrl(null);
                        setScanResult(null);
                      }}
                      variant="outline"
                    >
                      Try Different Food
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}