const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

class UserController {
  // register user
  async userSignup(req, res) {
    try {
      const { name, email, password } = req.body;
      let user = await User.findOne({ email });
      if (user) return res.status(400).json({ message: 'User already exists' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const verificationToken = crypto.randomBytes(20).toString('hex');
      
      // ensure role exists
      let userRole = await Role.findOne({ name: 'User' });
      if (!userRole) {
        userRole = await Role.create({ name: 'User' });
      }

      user = new User({
        name,
        email,
        password: hashedPassword,
        verificationToken,
        role: userRole._id
      });

      await user.save();
      const verificationUrl = `${req.protocol}://${req.get('host')}/api/users/verify/${verificationToken}`;
      console.log('--- VERIFICATION LINK ---');
      console.log(verificationUrl);
      console.log('-------------------------');
      const html = `<h1>Account Verification</h1>
                    <p>Thank you for registering! Please use the link below to verify your account:</p>
                    <p><a href="${verificationUrl}">${verificationUrl}</a></p>
                    <p>If the link above doesn't work, copy and paste it into your browser address bar.</p>`;
      
      const text = `Verify your Account: ${verificationUrl}`;
      
      try {
        await sendEmail({ email: user.email, subject: 'Account Verification', html, text });
        res.status(201).json({ message: 'User registered. Please check email.' });
      } catch (err) {
        user.verificationToken = undefined;
        await user.save();
        return res.status(500).json({ message: 'Email could not be sent' });
      }
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // register admin
  async adminSignup(req, res) {
    try {
      const { name, email, password } = req.body;
      let user = await User.findOne({ email });
      if (user) return res.status(400).json({ message: 'User already exists' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const verificationToken = crypto.randomBytes(20).toString('hex');
      
      // ensure role exists
      let adminRole = await Role.findOne({ name: 'Admin' });
      if (!adminRole) {
        adminRole = await Role.create({ name: 'Admin' });
      }

      user = new User({
        name,
        email,
        password: hashedPassword,
        verificationToken,
        role: adminRole._id
      });

      await user.save();
      const verificationUrl = `${req.protocol}://${req.get('host')}/api/users/verify/${verificationToken}`;
      console.log('--- VERIFICATION LINK ---');
      console.log(verificationUrl);
      console.log('-------------------------');
      const html = `<h1>Account Verification</h1>
                    <p>Thank you for registering as Admin! Please use the link below to verify your account:</p>
                    <p><a href="${verificationUrl}">${verificationUrl}</a></p>
                    <p>If the link above doesn't work, copy and paste it into your browser address bar.</p>`;
      
      const text = `Verify your Admin Account: ${verificationUrl}`;
      
      try {
        await sendEmail({ email: user.email, subject: 'Account Verification', html, text });
        res.status(201).json({ message: 'Admin registered. Please check email.' });
      } catch (err) {
        user.verificationToken = undefined;
        await user.save();
        return res.status(500).json({ message: 'Email could not be sent' });
      }
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // verify email
  async verifyEmail(req, res) {
    try {
      const user = await User.findOne({ verificationToken: req.params.token });
      if (!user) return res.status(400).json({ message: 'Invalid token' });
      user.isVerified = true;
      user.verificationToken = undefined;
      await user.save();
      res.status(200).json({ message: 'Email verified. You can login now.' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // login user
  async login(req, res) {
    try {
      const { email, password } = req.body;
      const users = await User.aggregate([
        { $match: { email: email.toLowerCase() } },
        { $lookup: { from: 'roles', localField: 'role', foreignField: '_id', as: 'role' } },
        { $unwind: '$role' }
      ]);
      const user = users[0];
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      if (!user.isVerified) return res.status(401).json({ message: 'Please verify your email' });

      const token = jwt.sign({ id: user._id, role: user.role.name }, process.env.JWT_SECRET, { expiresIn: '1d' });
      res.status(200).json({ token, user: { id: user._id, name: user.name, role: user.role.name } });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // get user profile
  async getProfile(req, res) {
    try {
      const profile = await User.aggregate([
        { $match: { _id: new mongoose.Types.ObjectId(req.user.id) } },
        { $lookup: { from: 'roles', localField: 'role', foreignField: '_id', as: 'role' } },
        { $unwind: '$role' },
        { $project: { password: 0, verificationToken: 0 } }
      ]);
      res.status(200).json(profile[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // update profile pic
  async editProfile(req, res) {
    try {
      const { name } = req.body;
      const updateData = { name };
      if (req.file) updateData.profilePic = req.file.path;
      await User.findByIdAndUpdate(req.user.id, updateData, { new: true });
      const profile = await User.aggregate([
        { $match: { _id: new mongoose.Types.ObjectId(req.user.id) } },
        { $lookup: { from: 'roles', localField: 'role', foreignField: '_id', as: 'role' } },
        { $unwind: '$role' },
        { $project: { password: 0 } }
      ]);
      res.status(200).json(profile[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new UserController();
