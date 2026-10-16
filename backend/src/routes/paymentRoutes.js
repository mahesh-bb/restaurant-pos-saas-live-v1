const router = require('express').Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Step A: Razorpay order બનાવવો
router.post('/create-order', async (req, res) => {
  try {
    const { amount } = req.body; // amount in ₹ (rupees)
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100), // paise માં convert
      currency: 'INR',
      receipt: 'order_' + Date.now()
    });
    res.json({ orderId: order.id, amount: order.amount, key: process.env.RAZORPAY_KEY_ID });
  } catch (e) {
    res.status(500).json({ error: 'Razorpay order બનાવવામાં ભૂલ' });
  }
});

// Step B: Payment verify કરવો (signature check — fake success ન ચાલે)
router.post('/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const sign = razorpay_order_id + '|' + razorpay_payment_id;
  const expectedSign = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(sign)
    .digest('hex');

  if (expectedSign === razorpay_signature) {
    res.json({ verified: true });
  } else {
    res.status(400).json({ verified: false, error: 'Payment verify ન થયું' });
  }
});

module.exports = router;