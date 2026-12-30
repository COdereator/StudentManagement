const express = require('express')
const { addStudent, getAllStudents, getStudent, addBatch, getAllStudentWithBatches, getAllBatches } = require('../controller/teacherController')
const { postAttendance, getAllAttendance, getAttendance } = require('../controller/attendanceController')

const teacherRouter = express.Router()

teacherRouter.post('/addStudent', addStudent)

teacherRouter.get('/getAllStudents', getAllStudents)

teacherRouter.get('/getStudent', getStudent)

teacherRouter.post('/addBatch', addBatch)

teacherRouter.get('/getAllStudentWithBatches', getAllStudentWithBatches)

teacherRouter.get('/getAllBatches', getAllBatches)

teacherRouter.post('/attendance', postAttendance)

teacherRouter.get('/getAllAttendance', getAllAttendance)

teacherRouter.get('/getAttendance', getAttendance)

module.exports = teacherRouter