const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/BookingController');
const { protect } = require('../middleware/auth');

router.get('/theaters/:movieId', bookingController.listTheatersForMovie);
router.post('/book', protect, bookingController.bookTicket);
router.put('/cancel/:id', protect, bookingController.cancelBooking);
router.get('/history', protect, bookingController.viewBookingHistory);

module.exports = router;
