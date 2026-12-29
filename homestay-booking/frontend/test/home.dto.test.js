import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toRoomSearchQuery } from '../src/features/home/model/home.model.js';

test('home search model preserves the backend filter query contract', () => {
  const query = toRoomSearchQuery({
    query: 'pine',
    locationFilter: 'Da Lat',
    checkIn: '2026-07-10',
    checkOut: '2026-07-12',
    guests: '2',
    bedrooms: '1',
    priceRange: '1m_1_5m',
    selectedAmenity: 'Wi-Fi',
    sort: 'rating',
    page: 2,
  });

  assert.deepEqual([...query.entries()], [
    ['q', 'pine'],
    ['location', 'Da Lat'],
    ['check_in', '2026-07-10'],
    ['check_out', '2026-07-12'],
    ['guests', '2'],
    ['bedrooms', '1'],
    ['min_price', '1000000'],
    ['max_price', '1500000'],
    ['amenity', 'Wi-Fi'],
    ['sort', 'rating'],
    ['page', '2'],
    ['limit', '9'],
  ]);
});
