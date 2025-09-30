// filepath: c:\Users\HASSAN\Desktop\login\ACL\src\controller\userController.js
import Joi from 'joi';
import { User } from '../modules/user.js';
import mongoose from 'mongoose';

// // validation schema for creating/updating a perk
// const perkSchema = Joi.object({
//   // check that title is at least 2 characters long, and required
//   title: Joi.string().min(2).required(),
//   // description is optional
//   description: Joi.string().allow(''),
//   // category must be one of the defined values, default to 'other'
//   category: Joi.string().valid('food','tech','travel','fitness','other').default('other'),
//   // discountPercent must be between 0 and 100, default to 0
//   discountPercent: Joi.number().min(0).max(100).default(0),
//   // merchant is optional
//   merchant: Joi.string().allow('')

// }); 





// Get a single perk by ID 
export async function getUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    console.log(user);
    if (!user) return res.status(404).json({ message: 'user not found' });
    res.json({ user });
    // next() is used to pass errors to the error handling middleware
  } catch (err) { next(err); }
}

// get all perks
export async function getAllUsers(req, res, next) {
  try {
    const user = await User.find();
    res.json(user);
  } catch (err) { next(err); }
}

// Create a new perk
export async function createUser(req, res, next) {
  try {
    // validate request body against schema
    // const { value, error } = perkSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });
     // ...value spreads the validated fields
    const doc = await User.create({ ...value});
    res.status(201).json({ user: doc });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Duplicate user found' });
    next(err);
  }
}
// TODO
// Update an existing perk by ID and validate only the fields that are being updated 
export async function updateUser(req, res, next) {
  //{new:true, runValidators:true}
  const updatData = req.body;

  const doc = await User.findByIdAndUpdate(req.params.id, updatData);
  if (!doc) {
    return res.status(404).json({ message: 'Perk not found' });
  }
  res.status(200).json({ perk: doc });

}


// Delete a perk by ID
export async function deleteUser(req, res, next) {
  try {
    const doc = await User.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Perk not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
}