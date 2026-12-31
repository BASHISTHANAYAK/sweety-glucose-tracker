import { Router } from 'express';
import {
  listPatients,
  getPatientReadings,
  getPatientReports,
} from '../controllers/doctorController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('doctor'));

router.get('/patients', listPatients);
router.get('/patients/:id/readings', getPatientReadings);
router.get('/patients/:id/reports', getPatientReports);

export default router;
