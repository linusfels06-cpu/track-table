import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Search, Star, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';

export default function RestaurantSelector({ restaurants, onSelect, onClose, day, preselectedMealType, preselectedTime }) {
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [mealCategory, setMealCategory] = useState(preselectedMealType || null);
  const [selectedHour, setSelectedHour] = useState('');
  const [selectedMinute, setSelectedMinute] = useState('');
  const [mealTime, setMealTime] = useState(preselectedTime || null);

  const getHourOptions = () => {
    if (mealCategory === 'breakfast') {
      return ['7 AM', '8 AM', '9 AM', '10 AM', '11 AM'];
    } else if (mealCategory === 'lunch') {
      return ['12 PM', '1 PM', '2 PM', '3 PM', '4 PM'];
    } else if (mealCategory === 'dinner') {
      return ['5 PM', '6 PM', '7 PM', '8 PM', '9 PM'];
    } else if (mealCategory === 'other') {
      return ['6 AM', '10 PM', '11 PM'];
    }
    return [];
  };

  const getMinuteOptions = () => {
    return Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));
  };

  const filteredRestaurants = restaurants.filter(r => {
    const matchesRating = ratingFilter === 'all' || r.rating === parseInt(ratingFilter);
    const matchesPrice = priceFilter === 'all' || r.price_range === priceFilter;
    const matchesSearch = searchTerm === '' || 
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.cuisine_type.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesRating && matchesPrice && matchesSearch;
  });

  const handleSelectDish = (dish) => {
    onSelect({
      restaurant: selectedRestaurant.name,
      dish: dish.name,
      calories: dish.calories,
      protein: dish.protein,
      carbs: dish.carbs,
      fat: dish.fat,
      price: dish.price,
      time: mealTime
    });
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
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Select Meal for {format(day, 'EEEE, MMM d')}</CardTitle>
                <p className="text-sm text-gray-600 mt-1">Choose a restaurant and dish</p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!mealCategory ? (
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 text-center">
                  <Clock className="w-8 h-8 mx-auto mb-3 text-blue-600" />
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">What type of meal?</h3>
                  <p className="text-sm text-gray-600 mb-4">Select your meal category</p>
                </div>
                
                <div className="grid grid-cols-1 gap-2">
                  <Button
                    variant="outline"
                    className="h-auto py-4 justify-start hover:bg-amber-50 hover:border-amber-400"
                    onClick={() => setMealCategory('breakfast')}
                  >
                    <div className="text-left">
                      <div className="font-semibold">Breakfast</div>
                      <div className="text-xs text-gray-600">7:00 AM - 11:59 AM</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-auto py-4 justify-start hover:bg-blue-50 hover:border-blue-400"
                    onClick={() => setMealCategory('lunch')}
                  >
                    <div className="text-left">
                      <div className="font-semibold">Lunch</div>
                      <div className="text-xs text-gray-600">12:00 PM - 4:59 PM</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-auto py-4 justify-start hover:bg-purple-50 hover:border-purple-400"
                    onClick={() => setMealCategory('dinner')}
                  >
                    <div className="text-left">
                      <div className="font-semibold">Dinner</div>
                      <div className="text-xs text-gray-600">5:00 PM - 9:59 PM</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-auto py-4 justify-start hover:bg-green-50 hover:border-green-400"
                    onClick={() => setMealCategory('other')}
                  >
                    <div className="text-left">
                      <div className="font-semibold">Other Meal</div>
                      <div className="text-xs text-gray-600">Early morning or late night</div>
                    </div>
                  </Button>
                </div>
              </div>
            ) : !mealTime ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-blue-50 p-3 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-gray-900 capitalize">{mealCategory}</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { setMealCategory(null); setSelectedHour(''); setSelectedMinute(''); setMealTime(null); }}>
                    Change
                  </Button>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-semibold text-gray-900">Select your meal time</Label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-sm text-gray-600 mb-2">Hour</Label>
                      <Select value={selectedHour} onValueChange={setSelectedHour}>
                        <SelectTrigger>
                          <SelectValue placeholder="Hour" />
                        </SelectTrigger>
                        <SelectContent>
                          {getHourOptions().map(hour => (
                            <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-sm text-gray-600 mb-2">Minute</Label>
                      <Select value={selectedMinute} onValueChange={setSelectedMinute}>
                        <SelectTrigger>
                          <SelectValue placeholder="Min" />
                        </SelectTrigger>
                        <SelectContent>
                          {getMinuteOptions().map(minute => (
                            <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button 
                    onClick={() => {
                      const [hour, period] = selectedHour.split(' ');
                      setMealTime(`${hour}:${selectedMinute} ${period}`);
                    }}
                    className="w-full"
                    disabled={!selectedHour || !selectedMinute}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            ) : !selectedRestaurant ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-blue-50 p-3 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-gray-900">{mealTime}</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { setMealCategory(null); setSelectedHour(''); setSelectedMinute(''); setMealTime(null); setSelectedRestaurant(null); }}>
                    Change Time
                  </Button>
                </div>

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

                {/* Restaurant List */}
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {filteredRestaurants.map((restaurant, idx) => (
                    <motion.button
                      key={restaurant.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.03 }}
                      onClick={() => setSelectedRestaurant(restaurant)}
                      className="w-full text-left p-4 rounded-lg border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-gray-900">{restaurant.name}</h3>
                          <p className="text-sm text-gray-600">{restaurant.cuisine_type} • {restaurant.neighborhood}</p>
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
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{selectedRestaurant.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock className="w-3 h-3 text-blue-600" />
                      <span className="text-sm text-gray-600">{mealTime}</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedRestaurant(null)}>
                    Back to Restaurants
                  </Button>
                </div>

                {/* Dish List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {selectedRestaurant.popular_dishes?.map((dish, idx) => (
                    <motion.button
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.05 }}
                      onClick={() => handleSelectDish(dish)}
                      className="w-full text-left p-4 rounded-lg border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-gray-900">{dish.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">
                            {dish.calories} cal • P:{dish.protein}g C:{dish.carbs}g F:{dish.fat}g
                          </p>
                        </div>
                        <span className="text-lg font-semibold text-green-600">${dish.price}</span>
                      </div>
                    </motion.button>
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