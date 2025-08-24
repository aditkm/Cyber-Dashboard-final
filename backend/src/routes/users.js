// --- DEBUGGING STEP: Log the imported auth module to the console ---
console.log("--- DEBUG: Imported from auth.js:", require('../middleware/auth'));

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { requirePermissions } = require('../middleware/auth');
const logger = require('../utils/logger');

// --- GET all users ---
router.get('/', requirePermissions(['users:read']), async (req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash');
    res.json(users);
  } catch (error) {
    logger.error('Error fetching users:', error);
    next(error);
  }
});

// --- GET a single user by ID ---
router.get('/:id', requirePermissions(['users:read']), async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select('-passwordHash');
        if (!user) {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
        }
        res.json(user);
    } catch (error) {
        logger.error(`Error fetching user ${req.params.id}:`, error);
        next(error);
    }
});


// --- CREATE a new user ---
router.post('/', requirePermissions(['users:write']), async (req, res, next) => {
    try {
        const { email, name, roles, status } = req.body;
        
        if (!email || !name || !roles) {
            return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email, name, and roles are required' } });
        }

        const newUser = new User({ email, name, roles, status });
        await newUser.save();
        
        const userResponse = newUser.toObject();
        delete userResponse.passwordHash;

        res.status(201).json(userResponse);
    } catch (error) {
        logger.error('Error creating user:', error);
        next(error);
    }
});

// --- UPDATE a user ---
router.patch('/:id', requirePermissions(['users:write']), async (req, res, next) => {
    try {
        const updates = req.body;
        delete updates.passwordHash; 

        const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select('-passwordHash');
        
        if (!user) {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
        }
        
        res.json(user);
    } catch (error) {
        logger.error(`Error updating user ${req.params.id}:`, error);
        next(error);
    }
});

// --- DELETE a user ---
router.delete('/:id', requirePermissions(['users:delete']), async (req, res, next) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
        }
        res.status(204).send();
    } catch (error) {
        logger.error(`Error deleting user ${req.params.id}:`, error);
        next(error);
    }
});


module.exports = router;
