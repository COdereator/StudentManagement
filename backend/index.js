const express = require('express')
const cors = require('cors')
const authRouter = require('./router/authRouter.js')
const teacherRouter = require('./router/teacherRouter.js')
const connectDB = require('./cofig/connectDB.js')
const { isTeacher } = require('./controller/authController.js')
const app = express()
require('dotenv').config({ quite: true })

// app.use(
//   cors({
//     origin: "https://stunning-space-parakeet-5g4j7v6wr5rjc5gw-5173.app.github.dev",
//     methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//     credentials: true,
//   })
// );

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/', (req, res) => {
    res.send('best')
})

app.use('/auth', authRouter)

app.use('/teacher', teacherRouter);

connectDB().then(() => {
    app.listen(5000, () => {
        console.log('server is listening')
    })
})