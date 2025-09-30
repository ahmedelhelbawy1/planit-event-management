// filepath: c:\Users\HASSAN\Desktop\login\ACL\src\routes\routes.js
import express from 'express';
const router = express.Router();
import * as userController from '../controller/userController.js';

router.get('/:id', userController.getUser);
router.get('/', userController.getAllUsers);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

export default router;