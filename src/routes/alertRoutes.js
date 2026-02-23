import express from "express";
import { getAlerts, markRead } from "../controller/alertController.js";
import authMiddleware from "../middleware/authMiddleware.js";


const router = express.Router();

router.get("/", authMiddleware, getAlerts);
router.get('/getAlerts', authMiddleware, getAlerts);
router.patch("/read/:id", authMiddleware, markRead);

export default router;
