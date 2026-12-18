import express from 'express'
import { isAuthenticated } from '../middlewares/isAuthenticated.js';
import { isAuthorized } from '../middlewares/isAuthorized.js';
import { ROLES } from '../constants/roles.js';
import { deleteReview, exportReview, getAllReviews, updateReviewsStatus } from '../controllers/review.js';


const router = express();
router.get('/', isAuthenticated, isAuthorized(ROLES.ADMIN), getAllReviews)
router.delete('/delete', isAuthenticated, isAuthorized(ROLES.ADMIN), deleteReview)
router.put('/update-status', isAuthenticated, isAuthorized(ROLES.ADMIN), updateReviewsStatus);
router.get('/export', isAuthenticated, isAuthorized(ROLES.ADMIN), exportReview)


export default router;