import { useState } from 'react';
import { createReview } from '../api/my-bookings.api.js';

export default function useReviewSubmission() {
  const [loading, setLoading] = useState(false);

  async function submitReview(reviewInput) {
    setLoading(true);
    try {
      return await createReview(reviewInput);
    } finally {
      setLoading(false);
    }
  }

  return { loading, submitReview };
}
