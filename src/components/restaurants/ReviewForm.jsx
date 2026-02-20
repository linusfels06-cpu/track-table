import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Star } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ReviewForm({ restaurant, onSubmit, onClose }) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [dishName, setDishName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [wouldRecommend, setWouldRecommend] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      dish_name: dishName,
      rating,
      review_text: reviewText,
      would_recommend: wouldRecommend,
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
        className="w-full max-w-lg"
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Review {restaurant.name}</CardTitle>
                <p className="text-sm text-gray-600 mt-1">Share your experience</p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Rating */}
              <div>
                <Label className="mb-2 block">Rating *</Label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= (hoveredRating || rating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-gray-600">{rating} stars</span>
                </div>
              </div>

              {/* Dish Name */}
              <div>
                <Label htmlFor="dish_name">Dish (Optional)</Label>
                <Input
                  id="dish_name"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="Which dish did you try?"
                  className="mt-1"
                />
              </div>

              {/* Review Text */}
              <div>
                <Label htmlFor="review_text">Your Review</Label>
                <Textarea
                  id="review_text"
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Tell us about your experience..."
                  className="mt-1 h-32"
                />
              </div>

              {/* Would Recommend */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="recommend"
                  checked={wouldRecommend}
                  onChange={(e) => setWouldRecommend(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <Label htmlFor="recommend" className="cursor-pointer">
                  I would recommend this
                </Label>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Submit Review
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}