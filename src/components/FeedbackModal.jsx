import React, { useState } from 'react';
import { X, Star, Heart, ThumbsUp, AlertCircle, Sparkles } from 'lucide-react';
import { api } from '../api';

const PRAISE_TAGS = [
  '😋 Delicious Food',
  '☕ Great Coffee & Drinks',
  '⚡ Fast Service',
  '📲 Easy QR Ordering',
  '🔥 Hot & Fresh',
  '🛋️ Cozy Cafe Vibe'
];

const PROBLEM_TAGS = [
  '⏳ Long Wait Time',
  '❄️ Food Temperature',
  '🌶️ Too Spicy / Salty',
  '💧 Water Refill Delay',
  '🧾 Bill Delay',
  '💨 Seating Comfort'
];

export default function FeedbackModal({ isOpen, onClose, orderId, tableId, restaurantId, onSubmitSuccess }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState([]);
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const isGoodReview = (hoverRating || rating) >= 4;

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleRatingChange = (newRating) => {
    setRating(newRating);
    setSelectedTags([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.submitFeedback(orderId, rating, comments, {
        tags: selectedTags,
        tableId,
        restaurantId
      });
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        if (onSubmitSuccess) onSubmitSuccess('Thank you for your feedback for Jungle Cafe 67!');
        onClose();
      }, 1600);
    } catch (err) {
      alert(err.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1E1D]/55 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-sm bg-[#FAF7F2] rounded-3xl p-5 sm:p-6 shadow-2xl border border-[#E5DDD0] text-[#1F1E1D]">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D97757]" />
              <h3 className="font-editorial font-semibold text-lg text-[#1F1E1D]">
                Rate Your Visit
              </h3>
            </div>
            <p className="text-xs text-[#6B645B]">Help our Jungle Cafe 67 team serve you better.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6B645B] hover:text-[#1F1E1D] rounded-full hover:bg-[#EFEAE0] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-2">
            <div className="w-14 h-14 bg-[#FDF1EC] border border-[#F0C6B6] text-[#D97757] rounded-full flex items-center justify-center mx-auto animate-bounce">
              <Heart className="w-7 h-7 fill-[#D97757]" />
            </div>
            <p className="font-editorial font-semibold text-[#1F1E1D] text-lg">
              Thank You for Visiting Jungle Cafe 67!
            </p>
            <p className="text-xs text-[#5C564E] max-w-xs mx-auto">
              We read every review and look forward to welcoming you again in Eachanari.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="py-3 space-y-4">
            <div className="flex flex-col items-center justify-center py-1">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleRatingChange(star)}
                    className="p-1 focus:outline-hidden transition-transform hover:scale-115 active:scale-95 cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        (hoverRating || rating) >= star
                          ? 'text-[#D97757] fill-[#D97757]'
                          : 'text-[#DDD5C7]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className={`text-xs font-bold mt-2 ${isGoodReview ? 'text-[#1F7A4C]' : 'text-[#B4690E]'}`}>
                {rating === 5 ? 'Exceptional & Delicious!' :
                 rating === 4 ? 'Really Good Experience' :
                 rating === 3 ? 'Average / Can Improve' :
                 rating === 2 ? 'Below Expectations' : 'Needs Immediate Attention'}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#5C564E] flex items-center gap-1.5">
                {isGoodReview ? (
                  <>
                    <ThumbsUp className="w-3.5 h-3.5 text-[#1F7A4C]" />
                    <span>What did you enjoy most?</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-[#B9382C]" />
                    <span>What can we improve?</span>
                  </>
                )}
              </label>

              <div className="flex flex-wrap gap-1.5">
                {(isGoodReview ? PRAISE_TAGS : PROBLEM_TAGS).map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        isSelected
                          ? isGoodReview
                            ? 'bg-[#1F7A4C] text-white'
                            : 'bg-[#B9382C] text-white'
                          : 'bg-white text-[#5C564E] hover:text-[#1F1E1D] border border-[#E5DDD0]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder={isGoodReview ? 'Any favorite drink or dish? Tell us...' : 'Tell us more so we can make it right...'}
              className="w-full text-xs p-3 rounded-xl border border-[#E5DDD0] outline-none focus:border-[#D97757] bg-white text-[#1F1E1D] placeholder-[#8A8277] resize-none"
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#D97757] hover:bg-[#C46343] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-sm cursor-pointer disabled:opacity-40"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
