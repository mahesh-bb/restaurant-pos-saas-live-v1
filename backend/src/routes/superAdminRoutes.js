const router = require('express').Router();
const c = require('../controllers/superAdminController');
const verifySuperAdmin = require('../middleware/verifySuperAdmin');

router.post('/login', c.login);
router.get('/restaurants', verifySuperAdmin, c.listRestaurants);
router.put('/restaurants/:id/subscription', verifySuperAdmin, c.updateSubscription);
router.post('/restaurants', verifySuperAdmin, c.createRestaurant);
router.get('/restaurants/:id/orders', verifySuperAdmin, c.restaurantOrders);

module.exports = router;