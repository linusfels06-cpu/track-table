import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Plus, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RestaurantForm({ restaurant, onSubmit, onClose }) {
  const [formData, setFormData] = useState(restaurant || {
    name: '',
    cuisine_type: '',
    neighborhood: '',
    address: '',
    phone: '',
    website: '',
    menu_url: '',
    price_range: '$$',
    rating: 4,
    popular_dishes: [],
  });

  const [newDish, setNewDish] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    price: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddDish = () => {
    if (newDish.name && newDish.calories) {
      setFormData(prev => ({
        ...prev,
        popular_dishes: [...(prev.popular_dishes || []), {
          ...newDish,
          calories: parseFloat(newDish.calories) || 0,
          protein: parseFloat(newDish.protein) || 0,
          carbs: parseFloat(newDish.carbs) || 0,
          fat: parseFloat(newDish.fat) || 0,
          price: parseFloat(newDish.price) || 0,
        }]
      }));
      setNewDish({ name: '', calories: '', protein: '', carbs: '', fat: '', price: '' });
    }
  };

  const handleRemoveDish = (index) => {
    setFormData(prev => ({
      ...prev,
      popular_dishes: prev.popular_dishes.filter((_, idx) => idx !== index)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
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
        className="w-full max-w-2xl max-h-[90vh] overflow-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>{restaurant ? 'Edit Restaurant' : 'Add New Restaurant'}</CardTitle>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="name">Restaurant Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="cuisine_type">Cuisine Type *</Label>
                  <Input
                    id="cuisine_type"
                    name="cuisine_type"
                    value={formData.cuisine_type}
                    onChange={handleChange}
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="neighborhood">Neighborhood</Label>
                  <Input
                    id="neighborhood"
                    name="neighborhood"
                    value={formData.neighborhood}
                    onChange={handleChange}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="price_range">Price Range</Label>
                  <Select value={formData.price_range} onValueChange={(value) => handleSelectChange('price_range', value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="$">$ Budget</SelectItem>
                      <SelectItem value="$$">$$ Moderate</SelectItem>
                      <SelectItem value="$$$">$$$ Upscale</SelectItem>
                      <SelectItem value="$$$$">$$$$ Fine Dining</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="rating">Rating</Label>
                  <Input
                    id="rating"
                    name="rating"
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    value={formData.rating}
                    onChange={handleChange}
                    className="mt-1"
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="https://..."
                    className="mt-1"
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="menu_url">Menu URL (External Link)</Label>
                  <Input
                    id="menu_url"
                    name="menu_url"
                    value={formData.menu_url}
                    onChange={handleChange}
                    placeholder="https://..."
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Dishes Section */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-semibold mb-3">Menu Items</h3>
                
                {/* Existing Dishes */}
                {formData.popular_dishes?.length > 0 && (
                  <div className="space-y-2 mb-4">
                    {formData.popular_dishes.map((dish, idx) => (
                      <div key={idx} className="bg-gray-50 p-3 rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{dish.name}</p>
                          <p className="text-xs text-gray-600">
                            {dish.calories} cal • ${dish.price}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveDish(idx)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add New Dish */}
                <div className="bg-blue-50 p-3 rounded-lg space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Add Dish</p>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Dish name"
                      value={newDish.name}
                      onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                    />
                    <Input
                      placeholder="Calories"
                      type="number"
                      value={newDish.calories}
                      onChange={(e) => setNewDish({ ...newDish, calories: e.target.value })}
                    />
                    <Input
                      placeholder="Price"
                      type="number"
                      step="0.01"
                      value={newDish.price}
                      onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Protein (g)"
                      type="number"
                      value={newDish.protein}
                      onChange={(e) => setNewDish({ ...newDish, protein: e.target.value })}
                    />
                    <Input
                      placeholder="Carbs (g)"
                      type="number"
                      value={newDish.carbs}
                      onChange={(e) => setNewDish({ ...newDish, carbs: e.target.value })}
                    />
                    <Input
                      placeholder="Fat (g)"
                      type="number"
                      value={newDish.fat}
                      onChange={(e) => setNewDish({ ...newDish, fat: e.target.value })}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddDish}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Dish
                  </Button>
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  {restaurant ? 'Update Restaurant' : 'Add Restaurant'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}