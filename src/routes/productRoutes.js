const router = require('express').Router();
const controller = require('../controllers/productController');
const { authorize } = require('../middlewares/auth');
const { idRules, productRules, searchRules, transactionRules, validate } = require('../middlewares/validation');

router.get('/', controller.list);
router.get('/search', searchRules, validate, controller.search);
router.post('/with-category', authorize('ADMIN'), transactionRules, validate, controller.withCategory);
router.get('/:id', idRules, validate, controller.get);
router.post('/', authorize('ADMIN'), productRules, validate, controller.create);
router.put('/:id', authorize('ADMIN'), idRules, productRules, validate, controller.update);
router.delete('/:id', authorize('ADMIN'), idRules, validate, controller.remove);
module.exports = router;
