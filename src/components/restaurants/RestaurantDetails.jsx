import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Star, MapPin, Phone, Globe, ExternalLink, Edit, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RestaurantDetails({ restaurant, reviews, onClose, onEdit, onReview }) {
  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : restaurant.rating;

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
        className="w-full max-w-3xl max-h-[90vh] overflow-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl">{restaurant.name}</CardTitle>
                <p className="text-gray-600 mt-1">{restaurant.cuisine_type}</p>
                <div className="flex items-center gap-2 mt-2">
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
                    {avgRating?.toFixed(1)} ({reviews.length} reviews)
                  </span>
                  <span className="text-sm font-semibold text-green-600">
                    {restaurant.price_range}
                  </span>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Contact Info */}
            <div className="space-y-2">
              {restaurant.address && (
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                  <span className="text-gray-700">{restaurant.address}</span>
                </div>
              )}
              {restaurant.neighborhood && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700">{restaurant.neighborhood}</span>
                </div>
              )}
              {restaurant.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700">{restaurant.phone}</span>
                </div>
              )}
              {restaurant.website && (
                <a
                  href={restaurant.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                >
                  <Globe className="w-4 h-4" />
                  Visit Website
                </a>
              )}
              {restaurant.menu_url && (
                <a
                  href={restaurant.menu_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Menu Online
                </a>
              )}
            </div>

            {/* Menu Items */}
            {restaurant.popular_dishes && restaurant.popular_dishes.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Menu Items</h3>
                <div className="space-y-2">
                  {restaurant.popular_dishes.map((dish, idx) => (
                    <div key={idx} className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">{dish.name}</p>
                          <p className="text-sm text-gray-600 mt-1">
                            {dish.calories} cal • P:{dish.protein}g C:{dish.carbs}g F:{dish.fat}g
                          </p>
                        </div>
                        <span className="text-lg font-semibold text-green-600">
                          ${dish.price}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold">Reviews</h3>
                <Button size="sm" onClick={onReview}>
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Write Review
                </Button>
              </div>
              {reviews.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">No reviews yet</p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {reviews.map((review) => (
                    <div key={review.id} className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < review.rating
                                  ? 'fill-yellow-400 text-yellow-400'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        {review.dish_name && (
                          <span className="text-xs text-gray-600">• {review.dish_name}</span>
                        )}
                      </div>
                      {review.review_text && (
                        <p className="text-sm text-gray-700">{review.review_text}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        by {review.created_by}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t">
              {restaurant.is_custom && (
                <Button variant="outline" onClick={onEdit} className="flex-1">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Restaurant
                </Button>
              )}
              <Button onClick={onClose} className="flex-1">
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}