const router = require('express').Router();
const controller = require('../controllers/categoryController');
const { authorize } = require('../middlewares/auth');
const { idRules, categoryRules, validate } = require('../middlewares/validation');

router.get('/', controller.list);
router.get('/:id', idRules, validate, controller.get);
router.post('/', authorize('ADMIN'), categoryRules, validate, controller.create);
router.put('/:id', authorize('ADMIN'), idRules, categoryRules, validate, controller.update);
router.delete('/:id', authorize('ADMIN'), idRules, validate, controller.remove);
module.exports = router;
