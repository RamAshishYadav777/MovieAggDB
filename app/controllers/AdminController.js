const mongoose = require('mongoose');
const Movie = require('../models/Movie');
const Theater = require('../models/Theater');

class AdminController {
  // adds movie
  async addMovie(req, res) {
    try {
      const movie = new Movie(req.body);
      await movie.save();
      res.status(201).json({ message: 'Movie added', movie });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // adds theater
  async addTheater(req, res) {
    try {
      const theater = new Theater(req.body);
      await theater.save();
      res.status(201).json({ message: 'Theater added', theater });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // list all theaters
  async listTheaters(req, res) {
    try {
      const theaters = await Theater.find();
      res.status(200).json(theaters);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // link movie to theater
  async assignMovieToTheater(req, res) {
    try {
      const { theaterId, screenNumber, movieId, showTime, availableSeats } = req.body;
      const theaters = await Theater.aggregate([{ $match: { _id: new mongoose.Types.ObjectId(theaterId) } }]);
      if (!theaters[0]) return res.status(404).json({ message: 'Theater not found' });
      const theater = await Theater.findById(theaterId);
      theater.shows.push({ movie: movieId, screenNumber, showTime, availableSeats });
      await theater.save();
      res.status(200).json({ message: 'Movie assigned', theater });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // list all movies
  async listMovies(req, res) {
    try {
      const movies = await Movie.aggregate([
        { $lookup: { from: 'theaters', localField: '_id', foreignField: 'shows.movie', as: 'theaterDetails' } },
        { $project: { name: 1, genre: 1, language: 1, duration: 1, numTheatersPlaying: { $size: '$theaterDetails' },
          theaters: { $map: { input: '$theaterDetails', as: 'theater', in: { name: '$$theater.name', location: '$$theater.location',
            shows: { $filter: { input: '$$theater.shows', as: 'show', cond: { $eq: ['$$show.movie', '$_id'] } } } } } } } }
      ]);
      res.status(200).json(movies);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // edit movie details
  async editMovie(req, res) {
    try {
      const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true });
      if (!movie) return res.status(404).json({ message: 'Movie not found' });
      const updatedMovie = await Movie.aggregate([{ $match: { _id: new mongoose.Types.ObjectId(req.params.id) } }]);
      res.status(200).json({ message: 'Movie updated', movie: updatedMovie[0] });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // delete movie
  async deleteMovie(req, res) {
    try {
      const movies = await Movie.aggregate([{ $match: { _id: new mongoose.Types.ObjectId(req.params.id) } }]);
      if (movies.length === 0) return res.status(404).json({ message: 'Movie not found' });
      await Movie.findByIdAndDelete(req.params.id);
      res.status(200).json({ message: 'Movie deleted' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new AdminController();
