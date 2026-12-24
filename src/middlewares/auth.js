const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const header = req.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access token missing' });
  }
  try {
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'User not authenticated' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    next();
  };
}

module.exports = { authenticate, authorize };
