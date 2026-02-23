import pool from '../config/connectdb.js'
import sendToken from '../utils/sendToken.js'
import bcrypt from 'bcrypt'

export const RegisterUser = async (req, res) => {
    try {
        let { name, email, password } = req.body

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Please provide all required fields" })
        }

        const userExists = await pool.query('SELECT * FROM users WHERE email=$1', [email])
        if (userExists.rows.length > 0) {
            return res.status(400).json({ message: "User already exists" })
        }
        const hashedPassword = await bcrypt.hash(password, 10)

        const newUser = await pool.query('INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING *',
            [name, email, hashedPassword || 'user'])

        const token  = sendToken(res, newUser.rows[0])
        res.status(201).json({ message: "User registered successfully", user: newUser.rows[0] })
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: "Server Error" })
    }
}

export const LoginUser = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ message: "Please provide all required fields" })
        }
        const user = await pool.query('SELECT * FROM users WHERE email=$1', [email])

        if (user.rows.length === 0) {
            return res.status(400).json({ message: "Invalid email or password" })
        }
        const ismatch = await bcrypt.compare(password, user.rows[0].password_hash)

        if (!ismatch) {
            return res.status(400).json({ message: "Invalid email or passworrd" })
        }
        const token = sendToken(res, user.rows[0])
        res.status(200).json({ message: "Login successful", user: user.rows[0],token })

    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Server Error" })
    }
}


export const getUserProfile = async (req, res) => {
    try {
        const userId = req.params.id
        const user = await pool.query('SELECT id, name, email, role, trust_score FROM users WHERE id=$1', [userId])
        res.status(200).json({ user: user.rows[0] })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Server Error" })
    }
}

export const logoutUser = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "development",
  });

  res.json({ message: "Logged out successfully" });
};

