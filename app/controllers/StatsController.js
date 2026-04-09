const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');

class StatsController {
  // list movies with total bookings
  async listMoviesWithTotalBookings(req, res) {
    try {
      const reports = await Booking.aggregate([
        { $match: { status: 'Booked' } },
        { $group: { _id: '$movie', totalTickets: { $sum: '$numTickets' } } },
        { $lookup: { from: 'movies', localField: '_id', foreignField: '_id', as: 'movieDetails' } },
        { $unwind: '$movieDetails' },
        { $project: { movieName: '$movieDetails.name', totalTickets: 1 } }
      ]);
      res.status(200).json(reports);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // list bookings by theater
  async listBookingsByTheater(req, res) {
    try {
      const reports = await Booking.aggregate([
        { $match: { status: 'Booked' } },
        { $group: { _id: { theater: '$theater', movie: '$movie', show: '$showTime' }, totalTickets: { $sum: '$numTickets' } } },
        { $lookup: { from: 'theaters', localField: '_id.theater', foreignField: '_id', as: 'theaterDetails' } },
        { $lookup: { from: 'movies', localField: '_id.movie', foreignField: '_id', as: 'movieDetails' } },
        { $unwind: '$theaterDetails' }, { $unwind: '$movieDetails' },
        { $project: { theaterName: '$theaterDetails.name', movieName: '$movieDetails.name', showTime: '$_id.show', totalTickets: 1 } }
      ]);
      res.status(200).json(reports);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // send booking summary to email
  async sendBookingSummaryToEmail(req, res) {
    try {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      const bookings = await Booking.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(user._id), status: 'Booked' } },
        { $lookup: { from: 'movies', localField: 'movie', foreignField: '_id', as: 'movie' } },
        { $lookup: { from: 'theaters', localField: 'theater', foreignField: '_id', as: 'theater' } },
        { $unwind: '$movie' }, { $unwind: '$theater' }
      ]);
      if (bookings.length === 0) return res.status(200).json({ message: 'No bookings found' });
      
      let tableRows = bookings.map(b => `<tr><td>${b.movie.name}</td><td>${b.theater.name}</td><td>${b.showTime}</td><td>${b.numTickets}</td></tr>`).join('');
      const html = `<h2>Your Booking Summary</h2><table border="1">${tableRows}</table>`;
      await sendEmail({ email: user.email, subject: 'Your Movie Booking Summary', html });
      res.status(200).json({ message: 'Summary sent' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new StatsController();
