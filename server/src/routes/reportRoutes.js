import { Router } from 'express';
import { daily, monthToDate, monthly, trends } from '../controllers/reportController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('patient'));

router.get('/daily', daily);
router.get('/month-to-date', monthToDate);
router.get('/monthly', monthly);
router.get('/trends', trends);

export default router;
