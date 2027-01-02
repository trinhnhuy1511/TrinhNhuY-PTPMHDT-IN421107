import assert from "node:assert/strict";
import test from "node:test";
import { toHostRevenueModel } from "./host-dashboard.model.js";

const rooms = [
  { id: 1, title: "Nhà ven hồ" },
  { id: 2, title: "Nhà phố" },
];

const bookings = [
  { id: 1, room_id: 1, unit_name: "Phòng A", guest_name: "An", check_in: "2027-01-02", check_out: "2027-01-05", nights: 3, total_price: 300, status: "confirmed" },
  { id: 2, room_id: 1, unit_name: "Phòng B", guest_name: "Bình", check_in: "2027-01-04", check_out: "2027-01-08", nights: 4, actual_nights: 2, total_price: 100, final_price: 60, refund_amount: 40, status: "checked_out" },
  { id: 3, room_id: 1, guest_name: "Chi", check_in: "2027-01-09", check_out: "2027-01-10", nights: 1, total_price: 80, deposit_amount: 30, deposit_status: "forfeited", no_show_at: "2027-01-09", status: "confirmed" },
  { id: 4, room_id: 1, guest_name: "Dung", check_in: "2027-01-11", check_out: "2027-01-12", nights: 1, total_price: 90, status: "cancelled" },
  { id: 5, room_id: 2, guest_name: "Em", check_in: "2027-01-13", check_out: "2027-01-14", nights: 1, total_price: 50, status: "checked_out" },
  { id: 6, room_id: 999, guest_name: "Ngoài chủ", check_in: "2027-01-14", check_out: "2027-01-15", nights: 1, total_price: 999, status: "checked_out" },
];

test("calculates revenue, actual nights, refunds, and retained no-show deposits", () => {
  const model = toHostRevenueModel({ rooms, bookings, today: "2027-01-15" });

  assert.equal(model.summary.currentMonth, 440);
  assert.equal(model.summary.sixMonths, 440);
  assert.equal(model.summary.orderCount, 4);
  assert.equal(model.summary.averageOrder, 110);
  assert.equal(model.summary.earlyRefunds, 40);
  assert.equal(model.summary.retainedDeposits, 30);
  assert.equal(model.months.at(-1).revenue, 440);
  assert.deepEqual(model.byHomestay.map(({ id, orderCount, nights, revenue }) => ({ id, orderCount, nights, revenue })), [
    { id: 1, orderCount: 3, nights: 5, revenue: 390 },
    { id: 2, orderCount: 1, nights: 1, revenue: 50 },
  ]);
});

test("filters to the owner's selected homestay and month", () => {
  const model = toHostRevenueModel({ rooms, bookings, today: "2027-01-15", homestayId: "1", month: "2027-01" });

  assert.deepEqual(model.byHomestay.map((item) => item.id), [1]);
  assert.equal(model.summary.sixMonths, 390);
  assert.equal(model.orders.length, 4);
  assert.equal(model.orders.some((item) => item.guest === "Ngoài chủ"), false);
  assert.equal(model.orders.find((item) => item.guest === "Bình").amount, 60);
});

test("uses booked nights by default and safely ignores cancellations and non-forfeited no-shows", () => {
  const model = toHostRevenueModel({
    rooms: [rooms[0]],
    today: "2027-01-15",
    bookings: [
      { id: 1, room_id: 1, check_in: "2027-01-01", nights: 2, total_price: 100, status: "confirmed" },
      { id: 2, room_id: 1, check_in: "2027-01-02", nights: 3, total_price: 100, status: "cancelled" },
      { id: 3, room_id: 1, check_in: "2027-01-03", nights: 1, total_price: 80, deposit_status: "demo_paid", no_show_at: "2027-01-03", status: "confirmed" },
    ],
  });

  assert.equal(model.summary.sixMonths, 100);
  assert.equal(model.summary.orderCount, 1);
  assert.equal(model.summary.retainedDeposits, 0);
  assert.equal(model.byHomestay[0].nights, 2);
});

test("uses the live early-checkout estimate for a guest still checked in", () => {
  const model = toHostRevenueModel({
    rooms: [rooms[0]],
    today: "2027-01-15",
    bookings: [{
      id: 1,
      room_id: 1,
      check_in: "2027-01-10",
      check_out: "2027-01-14",
      nights: 4,
      actual_nights: 4,
      early_checkout_preview: { actual_nights: 1 },
      total_price: 400,
      status: "checked_in",
    }],
  });

  assert.equal(model.byHomestay[0].nights, 1);
});
