import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Dumbbell, Clock, Flame, Target, TrendingUp, Wind, Play, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

export default function WorkoutDetails({ workout, onClose, onFindGyms }) {
  if (!workout) return null;

  const handleVideoSearch = (exerciseName) => {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(exerciseName + ' form tutorial')}`;
    window.open(searchUrl, '_blank');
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
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2 flex items-center gap-2">
                  <Dumbbell className="w-6 h-6 text-purple-600" />
                  {workout.name}
                </CardTitle>
                <p className="text-gray-600 capitalize">{workout.workout_type} • {workout.intensity} Intensity</p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 border-2 border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <p className="text-xs text-blue-700 font-semibold">Duration</p>
                </div>
                <p className="text-2xl font-bold text-blue-900">{workout.duration_minutes}<span className="text-sm">min</span></p>
              </div>
              <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-3 border-2 border-red-200">
                <div className="flex items-center gap-2 mb-1">
                  <Flame className="w-4 h-4 text-red-600" />
                  <p className="text-xs text-red-700 font-semibold">Calories</p>
                </div>
                <p className="text-2xl font-bold text-red-900">{workout.calories_to_burn}</p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 border-2 border-purple-200">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="w-4 h-4 text-purple-600" />
                  <p className="text-xs text-purple-700 font-semibold">Intensity</p>
                </div>
                <p className="text-lg font-bold text-purple-900 capitalize">{workout.intensity}</p>
              </div>
            </div>

            {/* Target Muscles */}
            {workout.target_muscles && workout.target_muscles.length > 0 && (
              <div className="bg-green-50 rounded-lg p-4 border-2 border-green-200">
                <h3 className="font-semibold text-green-900 mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Target Muscle Groups
                </h3>
                <div className="flex flex-wrap gap-2">
                  {workout.target_muscles.map((muscle, idx) => (
                    <span key={idx} className="px-3 py-1 bg-green-600 text-white text-sm font-semibold rounded-full">
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Warm-up */}
            {workout.warmup && (
              <div className="bg-orange-50 rounded-lg p-4 border-2 border-orange-200">
                <h3 className="font-semibold text-orange-900 mb-2 flex items-center gap-2">
                  <Wind className="w-4 h-4" />
                  Warm-up
                </h3>
                <p className="text-sm text-orange-800">{workout.warmup}</p>
              </div>
            )}

            {/* Exercise List */}
            {workout.exercises && workout.exercises.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-3 text-lg">Exercise List</h3>
                <div className="space-y-3">
                  {workout.exercises.map((exercise, idx) => (
                    <div key={idx} className="bg-white rounded-lg p-4 border-2 border-gray-200 hover:border-purple-300 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-gray-900">{idx + 1}. {exercise.name}</h4>
                        <span className="text-sm font-semibold text-purple-600">
                          {exercise.sets} x {exercise.reps}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                        <span>Rest: {exercise.rest_seconds}s</span>
                      </div>
                      {exercise.progression_notes && (
                        <div className="bg-blue-50 rounded p-2 mb-2">
                          <p className="text-xs text-blue-800">
                            <span className="font-semibold">Next week:</span> {exercise.progression_notes}
                          </p>
                        </div>
                      )}
                      <Button
                        onClick={() => handleVideoSearch(exercise.name)}
                        variant="outline"
                        size="sm"
                        className="w-full text-red-600 border-red-300 hover:bg-red-50"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Watch Tutorial
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Find Gyms Button */}
            {onFindGyms && (
              <Button
                onClick={onFindGyms}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
              >
                <MapPin className="w-4 h-4 mr-2" />
                Find Gyms Near Me
              </Button>
            )}

            {/* Cool-down */}
            {workout.cooldown && (
              <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
                <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                  <Wind className="w-4 h-4" />
                  Cool-down
                </h3>
                <p className="text-sm text-blue-800">{workout.cooldown}</p>
              </div>
            )}

            {/* Active Recovery Suggestions (Rest Days) */}
            {workout.active_recovery_suggestions && workout.active_recovery_suggestions.length > 0 && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-200">
                <h3 className="font-semibold text-green-900 mb-2 flex items-center gap-2">
                  <Wind className="w-4 h-4" />
                  Active Recovery Options
                </h3>
                <div className="space-y-1">
                  {workout.active_recovery_suggestions.map((activity, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm text-green-800">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-600"></div>
                      <span>{activity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Progression Tip */}
            {workout.progression_tip && (
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border-2 border-purple-200">
                <h3 className="font-semibold text-purple-900 mb-2 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Progression for Next Week
                </h3>
                <p className="text-sm text-purple-800">{workout.progression_tip}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}