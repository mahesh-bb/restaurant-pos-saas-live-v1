const router = require('express').Router();
const { login, forgotPassword, verifyOtp, resetPassword, restaurantInfo } = require('../controllers/authController');
const { enquiry } = require('../controllers/enquiryController');

router.post('/login', login);
router.get('/restaurant/:slug', restaurantInfo);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOtp);
router.post('/reset-password', resetPassword);
router.post('/enquiry', enquiry);

module.exports = router;