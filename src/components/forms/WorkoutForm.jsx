import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from 'lucide-react';
import { motion } from 'framer-motion';

export default function WorkoutForm({ onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    workout_type: 'cardio',
    name: '',
    date: new Date().toISOString().split('T')[0],
    duration_minutes: '',
    intensity: 'medium',
    calories_burned: '',
    notes: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'duration_minutes' || name === 'calories_burned' 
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

  const estimateCaloriesBurned = () => {
    const duration = formData.duration_minutes || 0;
    const intensityMultiplier = { low: 5, medium: 7, high: 10 }[formData.intensity];
    return Math.round(duration * intensityMultiplier);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.name && formData.duration_minutes) {
      const calories = formData.calories_burned || estimateCaloriesBurned();
      onSubmit({
        ...formData,
        calories_burned: calories,
      });
      setFormData({
        workout_type: 'cardio',
        name: '',
        date: new Date().toISOString().split('T')[0],
        duration_minutes: '',
        intensity: 'medium',
        calories_burned: '',
        notes: '',
      });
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
            Log a Workout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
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
              <Label htmlFor="workout_type">Workout Type</Label>
              <Select value={formData.workout_type} onValueChange={(value) => handleSelectChange('workout_type', value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cardio">Cardio</SelectItem>
                  <SelectItem value="strength">Strength</SelectItem>
                  <SelectItem value="hiit">HIIT</SelectItem>
                  <SelectItem value="yoga">Yoga</SelectItem>
                  <SelectItem value="walking">Walking</SelectItem>
                  <SelectItem value="swimming">Swimming</SelectItem>
                  <SelectItem value="cycling">Cycling</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="name">Workout Name *</Label>
            <Input
              id="name"
              name="name"
              placeholder="e.g., Morning Run, Gym Session"
              value={formData.name}
              onChange={handleChange}
              className="mt-1"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="duration_minutes">Duration (min) *</Label>
              <Input
                id="duration_minutes"
                name="duration_minutes"
                type="number"
                placeholder="30"
                value={formData.duration_minutes}
                onChange={handleChange}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="intensity">Intensity</Label>
              <Select value={formData.intensity} onValueChange={(value) => handleSelectChange('intensity', value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="calories_burned">Calories Burned</Label>
              <Input
                id="calories_burned"
                name="calories_burned"
                type="number"
                placeholder={estimateCaloriesBurned()}
                value={formData.calories_burned}
                onChange={handleChange}
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">Est: {estimateCaloriesBurned()}</p>
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Input
              id="notes"
              name="notes"
              placeholder="How did it feel? Any notes?"
              value={formData.notes}
              onChange={handleChange}
              className="mt-1"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700">
              Add Workout
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
    </motion.div>
  );
}