const express = require('express');
const router = express.Router();
const userController = require('../controllers/UserController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/signup/user', userController.userSignup);
router.post('/signup/admin', userController.adminSignup);
router.get('/verify/:token', userController.verifyEmail);
router.post('/login', userController.login);
router.get('/profile', protect, userController.getProfile);
router.put('/profile', protect, upload.single('profilePic'), userController.editProfile);

module.exports = router;
