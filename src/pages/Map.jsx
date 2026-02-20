import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { MapPin, Loader2 } from 'lucide-react';
import RestaurantMap from '../components/restaurants/RestaurantMap';
import RestaurantDetails from '../components/restaurants/RestaurantDetails';

export default function Map() {
  const [userLocation, setUserLocation] = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedGym, setSelectedGym] = useState(null);
  const [visibleBounds, setVisibleBounds] = useState(null);
  const [loadedAreas, setLoadedAreas] = useState(new Set());
  const [isLoadingArea, setIsLoadingArea] = useState(false);
  const [cachedRestaurants, setCachedRestaurants] = useState([]);
  const [cachedGyms, setCachedGyms] = useState([]);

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

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews'],
    queryFn: () => base44.entities.RestaurantReview.list('-created_date'),
  });

  const getRestaurantReviews = (restaurantId) => {
    return reviews.filter(r => r.restaurant_id === restaurantId);
  };

  const getBoundsKey = (bounds) => {
    if (!bounds) return null;
    return `${Math.floor(bounds.north * 100)}_${Math.floor(bounds.south * 100)}_${Math.floor(bounds.east * 100)}_${Math.floor(bounds.west * 100)}`;
  };

  const loadAreaData = useCallback(async (bounds) => {
    if (!bounds) return;
    
    const boundsKey = getBoundsKey(bounds);
    if (loadedAreas.has(boundsKey)) return;
    
    setIsLoadingArea(true);
    
    try {
      const centerLat = (bounds.north + bounds.south) / 2;
      const centerLng = (bounds.east + bounds.west) / 2;
      
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Find real restaurants and gyms in the New York City area centered at coordinates ${centerLat}, ${centerLng}.
        
IMPORTANT: Only return locations that are:
- Within NYC boundaries (Manhattan, Brooklyn, Queens, The Bronx, Staten Island)
- Actually exist and are real businesses
- Have accurate coordinates within the area bounded by:
  North: ${bounds.north}, South: ${bounds.south}, East: ${bounds.east}, West: ${bounds.west}

Return up to 50 total locations (mix of restaurants and gyms).

For each location provide:
- Exact name
- Full street address in NYC
- Precise latitude and longitude
- Phone number
- Website (if available)
- Rating (1-5)
- For restaurants: cuisine type, price range ($-$$$$), popular dishes with calories/protein/carbs/fat
- For gyms: type, amenities, price range`,
        add_context_from_internet: true,
        response_json_schema: {
          type: 'object',
          properties: {
            restaurants: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  address: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  cuisine_type: { type: 'string' },
                  rating: { type: 'number' },
                  price_range: { type: 'string' },
                  phone: { type: 'string' },
                  website: { type: 'string' },
                  neighborhood: { type: 'string' },
                  popular_dishes: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        calories: { type: 'number' },
                        protein: { type: 'number' },
                        carbs: { type: 'number' },
                        fat: { type: 'number' },
                        price: { type: 'number' }
                      }
                    }
                  }
                }
              }
            },
            gyms: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  address: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  type: { type: 'string' },
                  rating: { type: 'number' },
                  price_range: { type: 'string' },
                  phone: { type: 'string' },
                  website: { type: 'string' },
                  neighborhood: { type: 'string' },
                  amenities: {
                    type: 'array',
                    items: { type: 'string' }
                  }
                }
              }
            }
          }
        }
      });

      const newRestaurants = (response.restaurants || []).filter(r => 
        r.latitude && r.longitude &&
        r.latitude >= bounds.south && r.latitude <= bounds.north &&
        r.longitude >= bounds.west && r.longitude <= bounds.east
      );

      const newGyms = (response.gyms || []).filter(g => 
        g.latitude && g.longitude &&
        g.latitude >= bounds.south && g.latitude <= bounds.north &&
        g.longitude >= bounds.west && g.longitude <= bounds.east
      );

      // Deduplicate by name and location
      const dedupeRestaurants = [...cachedRestaurants];
      newRestaurants.forEach(newR => {
        const exists = dedupeRestaurants.some(r => 
          r.name === newR.name && 
          Math.abs(r.latitude - newR.latitude) < 0.001 &&
          Math.abs(r.longitude - newR.longitude) < 0.001
        );
        if (!exists) {
          dedupeRestaurants.push({ ...newR, id: `temp_${Date.now()}_${Math.random()}` });
        }
      });

      const dedupeGyms = [...cachedGyms];
      newGyms.forEach(newG => {
        const exists = dedupeGyms.some(g => 
          g.name === newG.name && 
          Math.abs(g.latitude - newG.latitude) < 0.001 &&
          Math.abs(g.longitude - newG.longitude) < 0.001
        );
        if (!exists) {
          dedupeGyms.push({ ...newG, id: `temp_${Date.now()}_${Math.random()}` });
        }
      });

      setCachedRestaurants(dedupeRestaurants);
      setCachedGyms(dedupeGyms);
      setLoadedAreas(prev => new Set([...prev, boundsKey]));
    } catch (error) {
      console.error('Error loading area data:', error);
    } finally {
      setIsLoadingArea(false);
    }
  }, [loadedAreas, cachedRestaurants, cachedGyms]);

  const handleMapMove = useCallback((bounds) => {
    setVisibleBounds(bounds);
    loadAreaData(bounds);
  }, [loadAreaData]);

  const visibleRestaurants = cachedRestaurants.filter(r => {
    if (!visibleBounds || !r.latitude || !r.longitude) return false;
    return r.latitude >= visibleBounds.south && r.latitude <= visibleBounds.north &&
           r.longitude >= visibleBounds.west && r.longitude <= visibleBounds.east;
  });

  const visibleGyms = cachedGyms.filter(g => {
    if (!visibleBounds || !g.latitude || !g.longitude) return false;
    return g.latitude >= visibleBounds.south && g.latitude <= visibleBounds.north &&
           g.longitude >= visibleBounds.west && g.longitude <= visibleBounds.east;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                <MapPin className="w-8 h-8 text-blue-600" />
                NYC Map
              </h1>
              <p className="text-gray-600">Explore restaurants and gyms across New York City</p>
            </div>
            {isLoadingArea && (
              <div className="flex items-center gap-2 text-blue-600">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm font-medium">Loading nearby locations...</span>
              </div>
            )}
          </div>
        </div>

        <RestaurantMap
          restaurants={visibleRestaurants}
          gyms={visibleGyms}
          onSelectRestaurant={setSelectedRestaurant}
          onSelectGym={(gym) => {
            if (gym.website) {
              window.open(gym.website, '_blank');
            } else {
              window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gym.name + ' ' + gym.address)}`, '_blank');
            }
          }}
          userLocation={userLocation}
          onMapMove={handleMapMove}
        />

        {selectedRestaurant && (
          <RestaurantDetails
            restaurant={selectedRestaurant}
            reviews={getRestaurantReviews(selectedRestaurant.id)}
            onClose={() => setSelectedRestaurant(null)}
            onEdit={() => {}}
            onReview={() => {}}
          />
        )}
      </div>
    </motion.div>
  );
}