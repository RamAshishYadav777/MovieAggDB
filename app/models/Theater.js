const mongoose = require('mongoose');

const theaterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  numScreens: {
    type: Number,
    required: true
  },
  shows: [
    {
      movie: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Movie',
        required: true
      },
      screenNumber: {
        type: Number,
        required: true
      },
      showTime: {
        type: String,
        required: true
      },
      availableSeats: {
        type: Number,
        required: true
      }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Theater', theaterSchema);
