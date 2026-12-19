import express from 'express'
import { isAuthenticated } from '../middlewares/isAuthenticated.js';
import { isAuthorized } from '../middlewares/isAuthorized.js';
import { ROLES } from '../constants/roles.js';
import { getCounts } from '../controllers/dashboard.js';



const router = express();
router.get('/count',  isAuthenticated, isAuthorized(ROLES.ADMIN), getCounts)

export default router;