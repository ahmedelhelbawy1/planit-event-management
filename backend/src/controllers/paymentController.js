import stripe from '../config/stripe.js';
import User from '../models/User.js';
import Workshop from '../models/Workshop.js';
import Trip from '../models/Trip.js';
import mongoose from 'mongoose';
import { sendPaymentReceiptEmail } from '../services/emailService.js';

// @desc    Create Stripe checkout session for workshop/trip registration
// @route   POST /api/payments/create-checkout-session
// @access  Protected (Student, Staff, TA, Professor)
export const createCheckoutSession = async (req, res) => {
  try {
    const { eventId, eventType, registrationData } = req.body;
    const userId = req.user.id;

    // Validate event type
    if (!['workshop', 'trip'].includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    // Get the event
    const EventModel = eventType === 'workshop' ? Workshop : Trip;
    const event = await EventModel.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: `${eventType} not found`
      });
    }

    // Check if event has a price (trips have price, workshops have requiredBudget)
    const price = eventType === 'trip' ? event.price : (event.requiredBudget || 0);
    
    if (price === 0) {
      return res.status(400).json({
        success: false,
        message: 'This event is free, no payment required'
      });
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'egp',
            product_data: {
              name: event.name,
              description: event.shortDescription || `Registration for ${event.name}`,
            },
            unit_amount: Math.round(price * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-cancel`,
      client_reference_id: userId,
      metadata: {
        eventId: eventId,
        eventType: eventType,
        userId: userId,
        registrationData: JSON.stringify(registrationData)
      }
    });

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url
      }
    });

  } catch (error) {
    console.error('Create checkout session error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Pay from wallet for workshop/trip registration
// @route   POST /api/payments/pay-from-wallet
// @access  Protected (Student, Staff, TA, Professor)
export const payFromWallet = async (req, res) => {
  try {
    const { eventId, eventType, registrationData } = req.body;
    const userId = req.user.id;

    // Validate event type
    if (!['workshop', 'trip'].includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    // Get the event
    const EventModel = eventType === 'workshop' ? Workshop : Trip;
    const event = await EventModel.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: `${eventType} not found`
      });
    }

    // Check if event has a price (trips have price, workshops have requiredBudget)
    const price = eventType === 'trip' ? event.price : (event.requiredBudget || 0);
    
    if (price === 0) {
      return res.status(400).json({
        success: false,
        message: 'This event is free, no payment required'
      });
    }

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    // Check if user has sufficient balance
    if (user.wallet.balance < price) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. You have ${user.wallet.balance} EGP but need ${price} EGP.`
      });
    }

    // Check if already registered (handle null userId)
    const alreadyRegistered = event.registrations.some(
      reg => reg.userId && reg.userId.toString() === userId
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this event'
      });
    }

    // Check capacity
    if (event.registrations.length >= event.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Event is at full capacity'
      });
    }

    // Deduct from wallet
    user.wallet.balance -= price;
    user.wallet.transactions.push({
      type: 'payment',
      amount: -price,
      description: `Payment for ${eventType}: ${event.name}`,
      eventId: eventId,
      eventType: eventType,
      createdAt: new Date()
    });

    // Register user for event
    event.registrations.push({
      userId: userId,
      name: registrationData.name,
      email: registrationData.email,
      studentStaffId: registrationData.studentStaffId,
      registeredAt: new Date(),
      paymentMethod: 'wallet',
      amountPaid: price
    });

    // Save both user and event
    await user.save();
    await event.save();

    // Send payment receipt email
    try {
      await sendPaymentReceiptEmail(
        user,
        event.name,
        eventType,
        price,
        'Wallet',
        null
      );
    } catch (emailError) {
      console.error('Failed to send payment receipt email:', emailError);
      // Don't fail the payment if email fails
    }

    res.json({
      success: true,
      message: 'Payment successful! You are now registered for the event.',
      data: {
        remainingBalance: user.wallet.balance,
        amountPaid: price
      }
    });

  } catch (error) {
    console.error('Pay from wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Verify Stripe payment and complete registration
// @route   GET /api/payments/verify-payment/:sessionId
// @access  Protected
export const verifyPayment = async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Retrieve the session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Payment session not found'
      });
    }

    // Check if payment was successful
    if (session.payment_status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment not completed'
      });
    }

    const { eventId, eventType, userId, registrationData } = session.metadata;
    const parsedRegistrationData = JSON.parse(registrationData);

    // Get the event
    const EventModel = eventType === 'workshop' ? Workshop : Trip;
    const event = await EventModel.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if already registered (prevent duplicate registrations, handle null userId)
    const alreadyRegistered = event.registrations.some(
      reg => reg.userId && reg.userId.toString() === userId
    );

    if (alreadyRegistered) {
      return res.json({
        success: true,
        message: 'Already registered for this event',
        data: {
          alreadyRegistered: true
        }
      });
    }

    // Check capacity
    if (event.registrations.length >= event.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Event is at full capacity'
      });
    }

    const price = eventType === 'trip' ? event.price : (event.requiredBudget || 0);

    // Register user for event
    event.registrations.push({
      userId: userId,
      name: parsedRegistrationData.name,
      email: parsedRegistrationData.email,
      studentStaffId: parsedRegistrationData.studentStaffId,
      registeredAt: new Date(),
      paymentMethod: 'stripe',
      amountPaid: price,
      stripeSessionId: sessionId
    });

    await event.save();

    // Send payment receipt email
    const user = await User.findById(userId);
    if (user) {
      try {
        await sendPaymentReceiptEmail(
          user,
          event.name,
          eventType,
          price,
          'Credit Card (Stripe)',
          sessionId
        );
      } catch (emailError) {
        console.error('Failed to send payment receipt email:', emailError);
        // Don't fail the payment if email fails
      }
    }

    res.json({
      success: true,
      message: 'Payment verified! You are now registered for the event.',
      data: {
        event: event.name,
        amountPaid: price
      }
    });

  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Cancel registration and refund to wallet
// @route   POST /api/payments/cancel-registration
// @access  Protected (Student, Staff, TA, Professor)
export const cancelRegistration = async (req, res) => {
  try {
    const { eventId, eventType } = req.body;
    const userId = req.user.id;

    // Validate event type
    if (!['workshop', 'trip'].includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    // Get the event
    const EventModel = eventType === 'workshop' ? Workshop : Trip;
    const event = await EventModel.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: `${eventType} not found`
      });
    }

    // Find user's registration (handle null userId)
    const registrationIndex = event.registrations.findIndex(
      reg => reg.userId && reg.userId.toString() === userId
    );

    if (registrationIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You are not registered for this event'
      });
    }

    const registration = event.registrations[registrationIndex];

    // Check if event has already started (prevent cancellation)
    const now = new Date();
    const eventStart = new Date(event.startDateTime);
    if (now >= eventStart) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel registration - event has already started or ended'
      });
    }

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    // Refund to wallet
    const refundAmount = registration.amountPaid || 0;
    
    if (refundAmount > 0) {
      user.wallet.balance += refundAmount;
      user.wallet.transactions.push({
        type: 'refund',
        amount: refundAmount,
        description: `Refund for cancelled ${eventType}: ${event.name}`,
        eventId: eventId,
        eventType: eventType,
        createdAt: new Date()
      });
    }

    // Remove registration
    event.registrations.splice(registrationIndex, 1);

    // Save both user and event
    await user.save();
    await event.save();

    res.json({
      success: true,
      message: `Registration cancelled successfully! ${refundAmount > 0 ? `${refundAmount} EGP has been refunded to your wallet.` : ''}`,
      data: {
        refundAmount: refundAmount,
        newBalance: user.wallet.balance
      }
    });

  } catch (error) {
    console.error('Cancel registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get user's wallet details
// @route   GET /api/payments/wallet
// @access  Protected (Student, Staff, TA, Professor)
export const getWallet = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select('wallet firstName lastName email');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
      await user.save();
    }

    res.json({
      success: true,
      data: {
        balance: user.wallet.balance || 0,
        transactions: user.wallet.transactions || []
      }
    });

  } catch (error) {
    console.error('Get wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Add funds to wallet (for testing/admin purposes)
// @route   POST /api/payments/add-funds
// @access  Protected
export const addFunds = async (req, res) => {
  try {
    const { amount } = req.body;
    const userId = req.user.id;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    user.wallet.balance += amount;
    user.wallet.transactions.push({
      type: 'deposit',
      amount: amount,
      description: 'Funds added to wallet',
      createdAt: new Date()
    });

    await user.save();

    res.json({
      success: true,
      message: 'Funds added successfully',
      data: {
        newBalance: user.wallet.balance
      }
    });

  } catch (error) {
    console.error('Add funds error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

