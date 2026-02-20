import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Sparkles, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AIReasoningModal({ item, type, onClose }) {
  if (!item) return null;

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
                <Sparkles className="w-6 h-6 text-purple-600" />
                Why AI Selected This {type === 'meal' ? 'Meal' : 'Workout'}
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Item Summary */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 border-2 border-purple-200">
              <h3 className="font-bold text-lg text-gray-900 mb-2">
                {type === 'meal' ? item.dish : item.name}
              </h3>
              {type === 'meal' && (
                <div className="grid grid-cols-4 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Calories:</span>
                    <span className="font-bold ml-1">{item.calories}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Protein:</span>
                    <span className="font-bold ml-1">{item.protein}g</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Carbs:</span>
                    <span className="font-bold ml-1">{item.carbs}g</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Fat:</span>
                    <span className="font-bold ml-1">{item.fat}g</span>
                  </div>
                </div>
              )}
              {type === 'workout' && (
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Duration:</span>
                    <span className="font-bold ml-1">{item.duration_minutes} min</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Intensity:</span>
                    <span className="font-bold ml-1 capitalize">{item.intensity}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Calories:</span>
                    <span className="font-bold ml-1">{item.calories_to_burn}</span>
                  </div>
                </div>
              )}
            </div>

            {/* AI Reasoning */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h4 className="font-semibold text-gray-900">AI Reasoning</h4>
              </div>
              <div className="bg-white rounded-lg p-4 border-2 border-gray-200">
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {item.ai_reasoning || 'No reasoning available for this item.'}
                </p>
              </div>
            </div>

            {/* Adaptation Notice */}
            {(item.adapted_from_skip || item.notes?.includes('Adjusted')) && (
              <div className="bg-amber-50 rounded-lg p-4 border-2 border-amber-300 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-900 mb-1">Adapted Plan</p>
                  <p className="text-sm text-amber-800">
                    This {type} was adjusted based on your recent activity to keep you on track with your goals.
                  </p>
                </div>
              </div>
            )}

            {/* Constraints Compliance */}
            {item.constraints_compliance && (
              <div className="space-y-2">
                <h4 className="font-semibold text-gray-900 text-sm">Compliance Check</h4>
                <div className="space-y-1">
                  {item.constraints_compliance.map((check, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      <span className="text-gray-700">{check}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}