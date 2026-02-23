import express from 'express'
import { RegisterUser,LoginUser, getUserProfile, logoutUser } from '../controller/authController.js'

const router = express.Router()

router.post('/registerUser',RegisterUser)
router.post('/loginUser', LoginUser)
router.get('/getUserProfile/:id', getUserProfile)
router.post('/logout', logoutUser)

export default router