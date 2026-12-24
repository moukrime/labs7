const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const controller = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');

const email = body('email').isString().isEmail().isLength({ max: 100 }).withMessage('Email invalide');
const password = body('password').isString().isLength({ min: 6 }).custom(value =>
  Buffer.byteLength(value, 'utf8') <= 72).withMessage('Mot de passe : 6 caracteres minimum et 72 octets maximum');
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) });
  }
  next();
}

router.post('/register',
  body('username').isString().trim().isLength({ min: 3, max: 50 }).withMessage('Nom : 3 a 50 caracteres'),
  email, password, validate, controller.register);
router.post('/login', email, password, validate, controller.login);
router.get('/me', authenticate, controller.getMe);
module.exports = router;
