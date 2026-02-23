import express from 'express';
import  { getVotesForTruth, voteTruth } from '../controller/votingController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const VotingRoutes = express.Router()

VotingRoutes.post('/vote/:truthId',authMiddleware,voteTruth)
VotingRoutes.get('/votes/:truthId',authMiddleware, getVotesForTruth)

export default VotingRoutes;