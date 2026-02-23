import express from 'express';
import { createTruth, deleteTruth, GeoMap, getAllTruths, getTruthById, updateTruth, } from '../controller/truthController.js';
import authmiddleware from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const Truthrouter = express.Router()


Truthrouter.post('/submitTruth', authmiddleware, upload.array('media', 6), createTruth)
Truthrouter.get('/getTruth/:id', authmiddleware, getTruthById)
Truthrouter.get('/geomap', authmiddleware, GeoMap)
Truthrouter.get('/', authmiddleware, getAllTruths)
Truthrouter.patch('/updateTruth/:id',authmiddleware, upload.array('media', 5), updateTruth );
Truthrouter.delete('/deleteTruth/:id', authmiddleware, deleteTruth)



export default Truthrouter;