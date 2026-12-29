import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RoomDetailResponseDtoSchema,
} from '../src/features/room-detail/dto/room-detail.dto.js';
import { toRoomDetailModel } from '../src/features/room-detail/model/room-detail.model.js';

test('room detail DTO is validated and mapped with existing empty-list fallbacks', () => {
  const dto = RoomDetailResponseDtoSchema.parse({
    room: {
      id: 8,
      title: 'Riverside',
      location: 'Da Lat',
      address: '1 Pine Street',
      description: 'A quiet homestay.',
      host_name: 'Host',
      price_per_night: 1000000,
      avg_rating: 0,
      review_count: 0,
      amenities: null,
      images: null,
    },
    units: null,
    reviews: null,
  });

  const model = toRoomDetailModel(dto);
  assert.deepEqual({
    amenities: model.room.amenities,
    images: model.room.images,
    units: model.units,
    reviews: model.reviews,
  }, {
    amenities: [],
    images: [],
    units: [],
    reviews: [],
  });
  assert.throws(() => RoomDetailResponseDtoSchema.parse({ units: [], reviews: [] }));
});
