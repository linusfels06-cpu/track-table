import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to recenter map when user location changes
function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 15);
    }
  }, [center, map]);
  return null;
}

// Custom icons
const restaurantIcon = L.divIcon({
  html: `<div style="background: #ff9500; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: 3px solid white;">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
      <path d="M8.1 13.34l2.83-2.83L3.91 3.5c-1.56 1.56-1.56 4.09 0 5.66l4.19 4.18zm6.78-1.81c1.53.71 3.68.21 5.27-1.38 1.91-1.91 2.28-4.65.81-6.12-1.46-1.46-4.2-1.1-6.12.81-1.59 1.59-2.09 3.74-1.38 5.27L3.7 19.87l1.41 1.41L12 14.41l6.88 6.88 1.41-1.41L13.41 13l1.47-1.47z"/>
    </svg>
  </div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -18]
});

const gymIcon = L.divIcon({
  html: `<div style="background: #9333ea; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: 3px solid white;">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
      <path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"/>
    </svg>
  </div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -18]
});

const userIcon = L.divIcon({
  html: `<div style="background: #007aff; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.3), 0 2px 8px rgba(0,0,0,0.3); border: 3px solid white;">
    <div style="background: white; width: 12px; height: 12px; border-radius: 50%;"></div>
  </div>`,
  className: '',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

export default function RestaurantMap({ restaurants, gyms = [], onSelectRestaurant, onSelectGym, userLocation, onMapMove }) {
  const defaultCenter = [40.7580, -73.9855]; // NYC center
  const mapCenter = userLocation || defaultCenter;
  const mapZoom = userLocation ? 15 : 12;

  const MapEvents = () => {
    const map = useMap();
    
    useEffect(() => {
      const updateBounds = () => {
        const bounds = map.getBounds();
        if (onMapMove) {
          onMapMove({
            north: bounds.getNorth(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            west: bounds.getWest()
          });
        }
      };

      // Initial load
      updateBounds();

      map.on('moveend', updateBounds);
      map.on('zoomend', updateBounds);

      return () => {
        map.off('moveend', updateBounds);
        map.off('zoomend', updateBounds);
      };
    }, [map]);

    return null;
  };

  return (
    <Card className="shadow-lg border-0 overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-blue-600" />
          NYC Restaurants & Gyms Map
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="h-[500px] w-full">
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            scrollWheelZoom={true}
            className="h-full w-full"
            style={{ background: '#f0f0f0' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
            <RecenterMap center={userLocation} />
            <MapEvents />
            
            {/* User location marker */}
            {userLocation && (
              <Marker 
                position={userLocation}
                icon={userIcon}
              >
                <Popup>
                  <div className="text-center">
                    <p className="font-bold text-blue-600">📍 You are here</p>
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Restaurant markers */}
            {restaurants.filter(r => r.latitude && r.longitude).map((restaurant) => (
              <Marker
                key={`restaurant-${restaurant.id}`}
                position={[restaurant.latitude, restaurant.longitude]}
                icon={restaurantIcon}
              >
                <Popup>
                  <div className="min-w-[200px]">
                    <h3 className="font-bold text-gray-900 mb-1">🍴 {restaurant.name}</h3>
                    <p className="text-xs text-gray-600 mb-1">{restaurant.cuisine_type}</p>
                    <p className="text-xs text-gray-600 mb-2">{restaurant.neighborhood}</p>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-amber-600">
                        {'⭐'.repeat(Math.round(restaurant.rating))}
                      </span>
                      <span className="text-sm font-semibold text-green-600">
                        {restaurant.price_range}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <Button
                        size="sm"
                        onClick={() => onSelectRestaurant?.(restaurant)}
                        className="w-full bg-orange-600 hover:bg-orange-700"
                      >
                        View Details
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          window.location.href = '/WeeklyPlan';
                        }}
                        className="w-full border-orange-600 text-orange-600 hover:bg-orange-50"
                      >
                        Add to Weekly Plan
                      </Button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Gym markers */}
            {gyms.filter(g => g.latitude && g.longitude).map((gym) => (
              <Marker
                key={`gym-${gym.id}`}
                position={[gym.latitude, gym.longitude]}
                icon={gymIcon}
              >
                <Popup>
                  <div className="min-w-[200px]">
                    <h3 className="font-bold text-gray-900 mb-1">💪 {gym.name}</h3>
                    <p className="text-xs text-gray-600 mb-1 capitalize">{gym.type}</p>
                    <p className="text-xs text-gray-600 mb-2">{gym.neighborhood}</p>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-amber-600">
                        {'⭐'.repeat(Math.round(gym.rating))}
                      </span>
                      <span className="text-sm font-semibold text-green-600">
                        {gym.price_range}
                      </span>
                    </div>
                    {gym.amenities && gym.amenities.length > 0 && (
                      <p className="text-xs text-gray-600 mb-2">
                        {gym.amenities.slice(0, 3).join(', ')}
                      </p>
                    )}
                    <Button
                      size="sm"
                      onClick={() => onSelectGym?.(gym)}
                      className="w-full bg-purple-600 hover:bg-purple-700"
                    >
                      View Gym
                    </Button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </CardContent>
    </Card>
  );
}