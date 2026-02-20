import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Star, DollarSign, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function RestaurantMealForm({ onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    restaurant_name: '',
    meal_name: '',
    meal_type: 'lunch',
    date: new Date().toISOString().split('T')[0],
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    notes: '',
  });

  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedDish, setSelectedDish] = useState(null);
  const [ratingFilter, setRatingFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: restaurants = [] } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => base44.entities.Restaurant.list(),
  });

  const filteredRestaurants = restaurants.filter(r => {
    const matchesRating = ratingFilter === 'all' || r.rating === parseInt(ratingFilter);
    const matchesPrice = priceFilter === 'all' || r.price_range === priceFilter;
    const matchesSearch = searchTerm === '' || 
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.cuisine_type.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesRating && matchesPrice && matchesSearch;
  });

  const handleSelectRestaurant = (restaurant) => {
    setSelectedRestaurant(restaurant);
    setFormData(prev => ({
      ...prev,
      restaurant_name: restaurant.name,
    }));
    setSelectedDish(null);
  };

  const handleSelectDish = (dish) => {
    setSelectedDish(dish);
    setFormData(prev => ({
      ...prev,
      meal_name: dish.name,
      calories: dish.calories,
      protein: dish.protein,
      carbs: dish.carbs,
      fat: dish.fat,
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'calories' || name === 'protein' || name === 'carbs' || name === 'fat' 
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
    if (formData.meal_name && formData.calories) {
      onSubmit(formData);
      setFormData({
        restaurant_name: '',
        meal_name: '',
        meal_type: 'lunch',
        date: new Date().toISOString().split('T')[0],
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        notes: '',
      });
      setSelectedRestaurant(null);
      setSelectedDish(null);
    }
  };

  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Log a Meal
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search restaurants or cuisine..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Rating" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ratings</SelectItem>
                  <SelectItem value="5">⭐⭐⭐⭐⭐ 5 Stars</SelectItem>
                  <SelectItem value="4">⭐⭐⭐⭐ 4 Stars</SelectItem>
                  <SelectItem value="3">⭐⭐⭐ 3 Stars</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priceFilter} onValueChange={setPriceFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Price" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Prices</SelectItem>
                  <SelectItem value="$">$ Budget</SelectItem>
                  <SelectItem value="$$">$$ Moderate</SelectItem>
                  <SelectItem value="$$$">$$$ Upscale</SelectItem>
                  <SelectItem value="$$$$">$$$$ Fine Dining</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Restaurant Selection */}
          <AnimatePresence>
            {!selectedRestaurant && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="max-h-64 overflow-y-auto space-y-2 border rounded-lg p-3"
              >
                {filteredRestaurants.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No restaurants found</p>
                ) : (
                  filteredRestaurants.map((restaurant, index) => (
                    <motion.button
                      key={restaurant.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      type="button"
                      onClick={() => handleSelectRestaurant(restaurant)}
                      className="w-full text-left p-3 rounded-lg border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                    >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-gray-900">{restaurant.name}</h3>
                        <p className="text-xs text-gray-600">{restaurant.cuisine_type} • {restaurant.neighborhood}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1">
                          {[...Array(Math.min(5, Math.max(0, Math.floor(restaurant.rating || 0))))].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          ))}
                        </div>
                        <span className="text-sm font-semibold text-green-600">{restaurant.price_range}</span>
                      </div>
                    </div>
                    </motion.button>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Dish Selection */}
          <AnimatePresence>
            {selectedRestaurant && !selectedDish && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">{selectedRestaurant.name}</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedRestaurant(null)}>
                    Change
                  </Button>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-2 border rounded-lg p-3">
                  {selectedRestaurant.popular_dishes?.map((dish, idx) => (
                    <motion.button
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.05 }}
                      type="button"
                      onClick={() => handleSelectDish(dish)}
                      className="w-full text-left p-3 rounded-lg border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                    >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-gray-900">{dish.name}</h4>
                        <p className="text-xs text-gray-600">{dish.calories} cal • P:{dish.protein}g C:{dish.carbs}g F:{dish.fat}g</p>
                      </div>
                      <span className="text-sm font-semibold text-green-600">${dish.price}</span>
                    </div>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form Fields */}
          <AnimatePresence>
            {selectedDish && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm font-semibold text-blue-900">
                  {selectedRestaurant.name} - {selectedDish.name}
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedDish(null)} className="mt-1">
                  Change Dish
                </Button>
              </div>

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
                  <Label htmlFor="meal_type">Meal Type</Label>
                  <Select value={formData.meal_type} onValueChange={(value) => handleSelectChange('meal_type', value)}>
                    <SelectTrigger className="mt-1">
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
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  placeholder="Any modifications or notes..."
                  value={formData.notes}
                  onChange={handleChange}
                  className="mt-1 h-20"
                />
              </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-amber-600 hover:bg-amber-700" disabled={!selectedDish}>
              Add Meal
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}