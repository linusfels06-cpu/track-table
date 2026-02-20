import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, MapPin, Phone, ExternalLink, Navigation, Star, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function GymFinder({ onClose, equipmentType }) {
  const [location, setLocation] = useState('');
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);

  const getCurrentLocation = () => {
    setUseCurrentLocation(true);
    setLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await searchGyms(`${latitude},${longitude}`);
        },
        (error) => {
          alert('Unable to get your location. Please enter your address manually.');
          setLoading(false);
          setUseCurrentLocation(false);
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
      setLoading(false);
      setUseCurrentLocation(false);
    }
  };

  const searchGyms = async (searchLocation) => {
    if (!searchLocation && !location) return;
    
    setLoading(true);
    try {
      const searchQuery = searchLocation || location;
      const equipmentContext = equipmentType === 'gym' 
        ? 'fitness centers and gyms' 
        : equipmentType === 'home'
        ? 'stores selling home fitness equipment (dumbbells, resistance bands, yoga mats)'
        : 'outdoor workout areas and parks with fitness equipment';

      const prompt = `Find ${equipmentContext} near ${searchQuery}. Provide a list of up to 8 locations with the following details for each:
- Name of the facility
- Full address
- Phone number (if available)
- Brief description
- Rating out of 5 stars (if available)
- Distance from the search location
- Website or Google Maps link

Use real-time internet data to provide accurate, up-to-date information.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: true,
        response_json_schema: {
          type: 'object',
          properties: {
            locations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  address: { type: 'string' },
                  phone: { type: 'string' },
                  description: { type: 'string' },
                  rating: { type: 'number' },
                  distance: { type: 'string' },
                  website: { type: 'string' }
                }
              }
            }
          }
        }
      });

      setGyms(response.locations || []);
    } catch (error) {
      console.error('Error finding gyms:', error);
      alert('Unable to find gyms. Please try again.');
    } finally {
      setLoading(false);
      setUseCurrentLocation(false);
    }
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
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
        >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-6 h-6 text-blue-600" />
                  Find Nearby Gyms & Fitness Centers
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">Discover gyms near you to complete your workouts</p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Section */}
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter your address or ZIP code"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchGyms()}
                  className="flex-1"
                />
                <Button 
                  onClick={() => searchGyms()}
                  disabled={loading || !location}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {loading && !useCurrentLocation ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <MapPin className="w-4 h-4 mr-2" />}
                  Search
                </Button>
              </div>
              <Button
                onClick={getCurrentLocation}
                disabled={loading}
                variant="outline"
                className="w-full"
              >
                {loading && useCurrentLocation ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Getting your location...
                  </>
                ) : (
                  <>
                    <Navigation className="w-4 h-4 mr-2" />
                    Use My Current Location
                  </>
                )}
              </Button>
            </div>

            {/* Results Section */}
            {gyms.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold text-lg text-gray-900">Found {gyms.length} Locations</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {gyms.map((gym, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                    >
                      <Card className="hover:shadow-lg transition-shadow border-2 border-gray-200 hover:border-blue-400">
                        <CardContent className="pt-4">
                          <div className="space-y-3">
                            <div>
                              <h4 className="font-bold text-gray-900 mb-1">{gym.name}</h4>
                              {gym.rating && (
                                <div className="flex items-center gap-1 mb-2">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-4 h-4 ${
                                        i < Math.floor(gym.rating)
                                          ? 'fill-yellow-400 text-yellow-400'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                  <span className="text-sm text-gray-600 ml-1">{gym.rating}</span>
                                </div>
                              )}
                              {gym.distance && (
                                <p className="text-sm text-blue-600 font-semibold mb-2">{gym.distance}</p>
                              )}
                            </div>

                            <div className="text-sm text-gray-700 space-y-1">
                              <p className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-500" />
                                {gym.address}
                              </p>
                              {gym.phone && (
                                <p className="flex items-center gap-2">
                                  <Phone className="w-4 h-4 flex-shrink-0 text-gray-500" />
                                  {gym.phone}
                                </p>
                              )}
                            </div>

                            {gym.description && (
                              <p className="text-xs text-gray-600">{gym.description}</p>
                            )}

                            {gym.website && (
                              <Button
                                onClick={() => window.open(gym.website, '_blank')}
                                variant="outline"
                                size="sm"
                                className="w-full"
                              >
                                <ExternalLink className="w-4 h-4 mr-2" />
                                Visit Website
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {gyms.length === 0 && !loading && (
              <div className="text-center py-12 text-gray-500">
                <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>Enter your location to find nearby gyms</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}