const express = require('express');
const router = express.Router();
const statsController = require('../controllers/StatsController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/movies-bookings', protect, adminOnly, statsController.listMoviesWithTotalBookings);
router.get('/theaters-bookings', protect, adminOnly, statsController.listBookingsByTheater);
router.get('/email-summary', protect, statsController.sendBookingSummaryToEmail);

module.exports = router;
