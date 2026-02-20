import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Target, Plus, CheckCircle, Edit2 } from 'lucide-react';

export default function Goals() {
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [formData, setFormData] = useState({
    goal_type: 'maintenance',
    daily_calorie_target: 2000,
    protein_target: 150,
    activity_level: 'moderate',
    target_weight: '',
    current_weight: '',
  });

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
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.HealthGoal.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setEditingGoal(null);
      resetForm();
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
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'daily_calorie_target' || name === 'protein_target' || name === 'target_weight' || name === 'current_weight'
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
    if (editingGoal) {
      updateGoalMutation.mutate({ id: editingGoal.id, data: formData });
    } else {
      createGoalMutation.mutate(formData);
    }
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormData({
      goal_type: goal.goal_type,
      daily_calorie_target: goal.daily_calorie_target,
      protein_target: goal.protein_target,
      activity_level: goal.activity_level,
      target_weight: goal.target_weight || '',
      current_weight: goal.current_weight || '',
    });
    setShowForm(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Target className="w-8 h-8 text-blue-600" />
            Health Goals
          </h1>
          <p className="text-gray-600">Define your fitness journey</p>
        </div>

        {/* Current Goals */}
        {goals.length > 0 && (
          <div className="space-y-4 mb-8">
            <h2 className="text-lg font-semibold text-gray-900">Your Goals</h2>
            {goals.map(goal => (
              <Card key={goal.id} className="shadow-lg border-0">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Goal Type</p>
                      <p className="text-lg font-bold text-gray-900 capitalize">
                        {goal.goal_type.replace('_', ' ')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Daily Calories</p>
                      <p className="text-lg font-bold text-blue-600">{goal.daily_calorie_target}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Protein Target</p>
                      <p className="text-lg font-bold text-red-600">{goal.protein_target}g</p>
                    </div>
                    {goal.current_weight && (
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Current Weight</p>
                        <p className="text-lg font-bold text-gray-900">{goal.current_weight} lbs</p>
                      </div>
                    )}
                    {goal.target_weight && (
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Target Weight</p>
                        <p className="text-lg font-bold text-green-600">{goal.target_weight} lbs</p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Activity Level</p>
                      <p className="text-sm font-semibold text-gray-900 capitalize">
                        {goal.activity_level.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleEdit(goal)}
                    variant="outline"
                    className="w-full mt-4"
                  >
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit Goal
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Form */}
        {showForm && (
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {editingGoal ? 'Update Goal' : 'Create New Goal'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="daily_calorie_target">Daily Calorie Target</Label>
                    <Input
                      id="daily_calorie_target"
                      name="daily_calorie_target"
                      type="number"
                      value={formData.daily_calorie_target}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="protein_target">Protein Target (g)</Label>
                    <Input
                      id="protein_target"
                      name="protein_target"
                      type="number"
                      value={formData.protein_target}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="current_weight">Current Weight (lbs)</Label>
                    <Input
                      id="current_weight"
                      name="current_weight"
                      type="number"
                      placeholder="Optional"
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
                      placeholder="Optional"
                      value={formData.target_weight}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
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
              </form>
            </CardContent>
          </Card>
        )}

        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base font-semibold"
          >
            <Plus className="w-5 h-5 mr-2" />
            {goals.length > 0 ? 'Add Another Goal' : 'Create Your First Goal'}
          </Button>
        )}
      </div>
    </div>
  );
}