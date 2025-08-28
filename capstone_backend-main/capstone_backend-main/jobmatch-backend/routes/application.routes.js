const router = require('express').Router();
const { body } = require('express-validator');
const applicationController = require('../controllers/application.controller');
const { verifyToken, requireStudent, requireEmployer } = require('../middleware/auth.middleware');
const { upload } = require('../middleware/upload');

// Validation rules
const submitApplicationValidation = [
  body('jobId').notEmpty().withMessage('Valid job ID required'),
  body('coverLetter').optional().trim(),
  body('applicantName').notEmpty().withMessage('Applicant name is required'),
  body('applicantPhone').notEmpty().withMessage('Applicant phone is required'),
  body('applicantEmail').isEmail().withMessage('Valid email is required'),
  body('educationLevel').isIn(['high_school', 'associate', 'bachelor', 'master', 'phd']).withMessage('Valid education level is required')
];

// Student routes
router.post('/', verifyToken, requireStudent, upload.single('resume'), submitApplicationValidation, applicationController.submitApplication);
router.get('/my-applications', verifyToken, requireStudent, applicationController.getMyApplications);
router.get('/stats', verifyToken, requireStudent, applicationController.getApplicationStats);
router.delete('/:applicationId', verifyToken, requireStudent, applicationController.withdrawApplication);

// Employer routes
router.get('/job/:jobId', verifyToken, requireEmployer, applicationController.getJobApplications);
router.patch('/:applicationId/status', verifyToken, requireEmployer, applicationController.updateApplicationStatus);

module.exports = router;