const express = require('express')
const { addStudent, getAllStudents } = require('../controller/teacherController')

const teacherRouter = express.Router()

teacherRouter.post('/addStudent', addStudent)

teacherRouter.get('/getAllStudents', getAllStudents)

module.exports = teacherRouter