import express from 'express';
import { createIncident, listIncidents, updateIncidentStatus } from '../controller/incidentController.js';
import authMiddleware, { isadmin, isresponder_admin_NGO } from '../middleware/authMiddleware.js';

const incidentRoutes = express.Router();


incidentRoutes.post('/createIncident',authMiddleware, isadmin, createIncident);
incidentRoutes.get('/allIncidents', authMiddleware,listIncidents);
incidentRoutes.post('/updateIncidentStatus/:id', authMiddleware, isresponder_admin_NGO, updateIncidentStatus);

export default incidentRoutes;