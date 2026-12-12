const express = require('express')
const { addStudent, getAllStudents, getStudent } = require('../controller/teacherController')

const teacherRouter = express.Router()

teacherRouter.post('/addStudent', addStudent)

teacherRouter.get('/getAllStudents', getAllStudents)

teacherRouter.get('/getStudent', getStudent)

module.exports = teacherRouter