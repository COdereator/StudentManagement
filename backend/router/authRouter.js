const express = require('express')
const { postRegister, postLogin, getMe } = require('../controller/authController.js')
const auth = require('../cofig/auth.js')

const authRouter = express.Router()

authRouter.post('/register', postRegister)

authRouter.post('/login', postLogin)

authRouter.get('/me', auth, getMe)

module.exports = authRouter