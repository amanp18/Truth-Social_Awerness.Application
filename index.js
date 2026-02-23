import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'
import pool from './src/config/connectdb.js'
import authRoutes from './src/routes/authRoutes.js'
import localTruthRoutes from './src/routes/localTruthRoutes.js'
import VotingRoutes from './src/routes/votingRoutes.js'
import incidentRoutes from './src/routes/incidentRoutes.js'
import alertRoutes from './src/routes/alertRoutes.js'

// ✅ ONLY THESE TWO ADDED
import http from 'http'
import { Server } from 'socket.io'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// DB test
app.get('/db-test', async (req, res) => {
  try {
    const result = await pool.query('Select current_database()')
    res.send("the database connected is " + result.rows[0].current_database)
  } catch (err) {
    res.status(500).send("Database connection error")
  }
})

app.get('/', (req, res) => {
  res.send('Hello World')
})

app.use('/uploads', express.static('uploads'))
app.use("/api/auth", authRoutes)
app.use('/api/truth', localTruthRoutes)
app.use('/api/voting', VotingRoutes)
app.use('/api/incident', incidentRoutes)
app.use('/api/alert', alertRoutes)

// ✅ HTTP SERVER
const server = http.createServer(app)

// ✅ SOCKET.IO INLINE
export const io = new Server(server, {
  cors: { origin: "*" }
})

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id)

  socket.on("join", (userId) => {
    socket.join(userId)
  })

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id)
  })
})

// ✅ LISTEN
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
