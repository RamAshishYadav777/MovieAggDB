const jwt = require('jsonwebtoken');
const User = require('../models/User');

// check token
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password').populate('role');
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'No token found' });
  }
};

// check if admin
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role && req.user.role.name === 'Admin') {
    next();
  } else {
    res.status(403).json({ message: 'Admin only' });
  }
};

module.exports = { protect, adminOnly };
