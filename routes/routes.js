import { Router } from 'express';
import { getUser, createUser, updateUser, deleteUser, getAllUsers} from '../controllers/userController.js';

const router = Router();


router.get('/all', getAllUsers);
router.get('/:id', getUser);
router.post('/', createUser);
// put vs patch: put is for full updates, patch is for partial updates. they will both work,However it is just a convention.
router.patch('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;