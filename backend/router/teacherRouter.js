const express = require('express')
const { addStudent, getAllStudents, getStudent, addBatch, getAllStudentWithBatches, getAllBatches } = require('../controller/teacherController')

const teacherRouter = express.Router()

teacherRouter.post('/addStudent', addStudent)

teacherRouter.get('/getAllStudents', getAllStudents)

teacherRouter.get('/getStudent', getStudent)

teacherRouter.post('/addBatch', addBatch)

teacherRouter.get('/getAllStudentWithBatches', getAllStudentWithBatches)

teacherRouter.get('/getAllBatches', getAllBatches)

module.exports = teacherRouter