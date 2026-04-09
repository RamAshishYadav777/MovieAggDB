const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Theater = require('../models/Theater');

class BookingController {
  // list theaters for a movie
  async listTheatersForMovie(req, res) {
    try {
      const theaters = await Theater.aggregate([
        { $match: { 'shows.movie': new mongoose.Types.ObjectId(req.params.movieId) } },
        { $lookup: { from: 'movies', localField: 'shows.movie', foreignField: '_id', as: 'movieDetails' } }
      ]);
      res.status(200).json(theaters);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // book a ticket
  async bookTicket(req, res) {
    try {
      const { movieId, theaterId, screenNumber, showTime, numTickets } = req.body;
      const theater = await Theater.findById(theaterId);
      if (!theater) return res.status(404).json({ message: 'Theater not found' });
      const show = theater.shows.find(
        (s) => (s.movie.toString() === movieId && s.screenNumber === parseInt(screenNumber) && s.showTime === showTime)
      );
      if (!show || show.availableSeats < numTickets) {
        return res.status(400).json({ message: 'Requested show timing not available or sold out' });
      }
      show.availableSeats -= numTickets;
      await theater.save();
      const bookingData = new Booking({ user: req.user.id, movie: movieId, theater: theaterId, screenNumber, showTime, numTickets });
      await bookingData.save();
      const booking = await Booking.aggregate([
        { $match: { _id: bookingData._id } },
        { $lookup: { from: 'movies', localField: 'movie', foreignField: '_id', as: 'movie' } },
        { $unwind: '$movie' }
      ]);
      res.status(201).json({ message: 'Tickets booked successfully', booking: booking[0] });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // cancel booking
  async cancelBooking(req, res) {
    try {
      const bookings = await Booking.aggregate([{ $match: { _id: new mongoose.Types.ObjectId(req.params.id) } }]);
      const bookingData = bookings[0];
      if (!bookingData || bookingData.status === 'Cancelled') return res.status(404).json({ message: 'Booking not found' });
      await Booking.findByIdAndUpdate(req.params.id, { status: 'Cancelled' });
      const theater = await Theater.findById(bookingData.theater);
      const show = theater.shows.find(
        (s) => (s.movie.toString() === bookingData.movie.toString() && s.screenNumber === bookingData.screenNumber && s.showTime === bookingData.showTime)
      );
      if (show) {
        show.availableSeats += bookingData.numTickets;
        await theater.save();
      }
      res.status(200).json({ message: 'Booking cancelled. Seats returned.' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // view booking history
  async viewBookingHistory(req, res) {
    try {
      const history = await Booking.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
        { $lookup: { from: 'movies', localField: 'movie', foreignField: '_id', as: 'movie' } },
        { $lookup: { from: 'theaters', localField: 'theater', foreignField: '_id', as: 'theater' } },
        { $unwind: '$movie' }, { $unwind: '$theater' }
      ]);
      res.status(200).json(history);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new BookingController();
