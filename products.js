const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/stats', authenticate, authorize('admin'), ctrl.getProductStats);
router.get('/', ctrl.getProducts);
router.get('/:id', ctrl.getProduct);
router.post('/', authenticate, authorize('admin'), ctrl.createProduct);
router.put('/:id', authenticate, authorize('admin'), ctrl.updateProduct);
router.delete('/:id', authenticate, authorize('admin'), ctrl.deleteProduct);

module.exports = router;
