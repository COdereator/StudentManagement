const express = require('express')
const { addStudent, getAllStudents, getStudent, addBatch } = require('../controller/teacherController')

const teacherRouter = express.Router()

teacherRouter.post('/addStudent', addStudent)

teacherRouter.get('/getAllStudents', getAllStudents)

teacherRouter.get('/getStudent', getStudent)

teacherRouter.post('/addBatch', addBatch)

module.exports = teacherRouter