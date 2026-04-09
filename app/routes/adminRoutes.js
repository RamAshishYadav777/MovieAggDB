const express = require('express');
const router = express.Router();
const adminController = require('../controllers/AdminController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/movie/add', protect, adminOnly, adminController.addMovie);
router.post('/theater/add', protect, adminOnly, adminController.addTheater);
router.get('/theater/all', adminController.listTheaters);
router.post('/assign', protect, adminOnly, adminController.assignMovieToTheater);
router.get('/movie/all', adminController.listMovies);
router.put('/movie/edit/:id', protect, adminOnly, adminController.editMovie);
router.delete('/movie/delete/:id', protect, adminOnly, adminController.deleteMovie);

module.exports = router;
