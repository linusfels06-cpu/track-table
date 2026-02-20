import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Star, Edit, MessageSquare, ExternalLink, Navigation, MapPin, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import RestaurantForm from '../components/restaurants/RestaurantForm';
import RestaurantDetails from '../components/restaurants/RestaurantDetails';
import ReviewForm from '../components/restaurants/ReviewForm';
import RestaurantMap from '../components/restaurants/RestaurantMap';

export default function Restaurants() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [sortBy, setSortBy] = useState('rating');

  const queryClient = useQueryClient();

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.log('Location access denied');
        }
      );
    }
  }, []);

  const { data: restaurants = [] } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => base44.entities.Restaurant.list('-created_date'),
  });

  const { data: gyms = [] } = useQuery({
    queryKey: ['gyms'],
    queryFn: () => base44.entities.Gym.list('-created_date'),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews'],
    queryFn: () => base44.entities.RestaurantReview.list('-created_date'),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.HealthGoal.filter({ is_active: true }),
  });

  const activeGoal = goals[0];

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 3959;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const scoreRestaurant = (restaurant) => {
    if (!activeGoal || !restaurant.popular_dishes) return 0;
    
    const targetCalories = activeGoal.daily_calorie_target / 3;
    const targetProtein = activeGoal.protein_target / 3;
    
    let score = 0;
    restaurant.popular_dishes.forEach(dish => {
      const calorieScore = 100 - Math.abs(dish.calories - targetCalories) / 10;
      const proteinScore = dish.protein >= targetProtein ? 100 : (dish.protein / targetProtein) * 100;
      score += (calorieScore + proteinScore) / 2;
    });
    
    return score / restaurant.popular_dishes.length;
  };

  const createRestaurantMutation = useMutation({
    mutationFn: (data) => base44.entities.Restaurant.create({ ...data, is_custom: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['restaurants'] });
      setShowForm(false);
      setEditingRestaurant(null);
    },
  });

  const updateRestaurantMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Restaurant.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['restaurants'] });
      setShowForm(false);
      setEditingRestaurant(null);
      setSelectedRestaurant(null);
    },
  });

  const createReviewMutation = useMutation({
    mutationFn: (data) => base44.entities.RestaurantReview.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setShowReviewForm(false);
    },
  });

  const handleSubmit = (data) => {
    if (editingRestaurant) {
      updateRestaurantMutation.mutate({ id: editingRestaurant.id, data });
    } else {
      createRestaurantMutation.mutate(data);
    }
  };

  const handleEdit = (restaurant) => {
    setEditingRestaurant(restaurant);
    setShowForm(true);
    setSelectedRestaurant(null);
  };

  const handleReviewSubmit = (data) => {
    createReviewMutation.mutate(data);
  };

  let filteredRestaurants = restaurants.filter(r =>
    searchTerm === '' ||
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.cuisine_type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  filteredRestaurants = filteredRestaurants.map(r => {
    const distance = userLocation && r.latitude && r.longitude
      ? calculateDistance(userLocation[0], userLocation[1], r.latitude, r.longitude)
      : null;
    const healthScore = scoreRestaurant(r);
    
    return { ...r, distance, healthScore };
  });

  if (sortBy === 'distance' && userLocation) {
    filteredRestaurants.sort((a, b) => (a.distance || 999) - (b.distance || 999));
  } else if (sortBy === 'rating') {
    filteredRestaurants.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } else if (sortBy === 'health') {
    filteredRestaurants.sort((a, b) => (b.healthScore || 0) - (a.healthScore || 0));
  }

  const getRestaurantReviews = (restaurantId) => {
    return reviews.filter(r => r.restaurant_id === restaurantId);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">My Restaurants</h1>
            <p className="text-gray-600">Discover places near you that match your goals</p>
          </div>
          <div className="flex gap-2">
            {userLocation && (
              <Button
                variant="outline"
                onClick={() => setShowMap(!showMap)}
              >
                <MapPin className="w-4 h-4 mr-2" />
                {showMap ? 'Hide' : 'Show'} Map
              </Button>
            )}
            <Button
              onClick={() => {
                setShowForm(true);
                setEditingRestaurant(null);
              }}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Restaurant
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="shadow-lg border-0 mb-6">
          <CardContent className="pt-6 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="Search restaurants or cuisine type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 py-6 text-lg"
              />
            </div>
            
            <div className="flex gap-2 flex-wrap">
              <Button
                size="sm"
                variant={sortBy === 'distance' ? 'default' : 'outline'}
                onClick={() => setSortBy('distance')}
                disabled={!userLocation}
              >
                <Navigation className="w-3 h-3 mr-1" />
                Nearest
              </Button>
              <Button
                size="sm"
                variant={sortBy === 'rating' ? 'default' : 'outline'}
                onClick={() => setSortBy('rating')}
              >
                <Star className="w-3 h-3 mr-1" />
                Top Rated
              </Button>
              <Button
                size="sm"
                variant={sortBy === 'health' ? 'default' : 'outline'}
                onClick={() => setSortBy('health')}
                disabled={!activeGoal}
              >
                <Target className="w-3 h-3 mr-1" />
                Best for Goals
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Map */}
        <AnimatePresence>
          {showMap && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <RestaurantMap
                restaurants={filteredRestaurants}
                gyms={gyms}
                onSelectRestaurant={setSelectedRestaurant}
                onSelectGym={(gym) => window.open(gym.website || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gym.name + ' ' + gym.address)}`, '_blank')}
                userLocation={userLocation}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Restaurant Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRestaurants.map((restaurant, idx) => {
            const restaurantReviews = getRestaurantReviews(restaurant.id);
            const avgRating = restaurantReviews.length > 0
              ? restaurantReviews.reduce((sum, r) => sum + r.rating, 0) / restaurantReviews.length
              : restaurant.rating;

            return (
              <motion.div
                key={restaurant.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
              >
                <Card className="hover:shadow-xl transition-all cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-1">{restaurant.name}</CardTitle>
                        <p className="text-sm text-gray-600">{restaurant.cuisine_type}</p>
                        {restaurant.neighborhood && (
                          <p className="text-xs text-gray-500">{restaurant.neighborhood}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {restaurant.is_custom && (
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                            Custom
                          </span>
                        )}
                        <span className="text-sm font-semibold text-green-600">
                          {restaurant.price_range}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.round(avgRating)
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-gray-600">
                        {avgRating?.toFixed(1)} ({restaurantReviews.length} reviews)
                      </span>
                    </div>

                    {/* Location & Health Info */}
                    <div className="flex flex-wrap gap-1 mb-2">
                      {restaurant.distance && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Navigation className="w-3 h-3" />
                          {restaurant.distance.toFixed(1)} mi
                        </span>
                      )}
                      {activeGoal && restaurant.healthScore > 0 && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Target className="w-3 h-3" />
                          {Math.round(restaurant.healthScore)}% match
                        </span>
                      )}
                    </div>

                    {restaurant.popular_dishes && restaurant.popular_dishes.length > 0 && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Popular Dishes:</p>
                        <div className="flex flex-wrap gap-1">
                          {restaurant.popular_dishes.slice(0, 3).map((dish, idx) => (
                            <span
                              key={idx}
                              className="text-xs bg-amber-50 text-amber-800 px-2 py-1 rounded"
                            >
                              {dish.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedRestaurant(restaurant)}
                        className="flex-1"
                      >
                        View Details
                      </Button>
                      {restaurant.is_custom && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(restaurant)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRestaurant(restaurant);
                          setShowReviewForm(true);
                        }}
                      >
                        <MessageSquare className="w-4 h-4" />
                      </Button>
                    </div>

                    {restaurant.menu_url && (
                      <a
                        href={restaurant.menu_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        View Menu Online
                      </a>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Restaurant Form Modal */}
        <AnimatePresence>
          {showForm && (
            <RestaurantForm
              restaurant={editingRestaurant}
              onSubmit={handleSubmit}
              onClose={() => {
                setShowForm(false);
                setEditingRestaurant(null);
              }}
            />
          )}
        </AnimatePresence>

        {/* Restaurant Details Modal */}
        <AnimatePresence>
          {selectedRestaurant && !showReviewForm && (
            <RestaurantDetails
              restaurant={selectedRestaurant}
              reviews={getRestaurantReviews(selectedRestaurant.id)}
              onClose={() => setSelectedRestaurant(null)}
              onEdit={() => handleEdit(selectedRestaurant)}
              onReview={() => setShowReviewForm(true)}
            />
          )}
        </AnimatePresence>

        {/* Review Form Modal */}
        <AnimatePresence>
          {showReviewForm && selectedRestaurant && (
            <ReviewForm
              restaurant={selectedRestaurant}
              onSubmit={handleReviewSubmit}
              onClose={() => setShowReviewForm(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}