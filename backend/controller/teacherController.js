const bcrypt = require('bcryptjs')
const Student = require('../models/studentModels')
const Batch = require('../models/batchModels')
const mongoose = require('mongoose')

exports.addStudent = async (req, res) => {
    try {
        const {
            name,
            email,
            course,
            phone,
            parentPhone
        } = req.body;

        let courses = course.split('&').map((item) => item.trim()).filter(Boolean)

        if (!name || !email || !courses.length === 0 || !phone) {
            return res.status(400).json({
                result: false,
                msg: 'Please provide all required fields'
            });
        }

        const existingStudent = await Student.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingStudent) {
            return res.status(409).json({
                result: false,
                msg: 'Student already exists'
            });
        }

        const randomPassword = name + Math.floor(Math.random() * 5000)
        const hashedPassword = await bcrypt.hash(randomPassword, 10);

        const newStudent = await Student.create({
            name,
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            courses,
            phone,
            parentPhone
        });

        return res.status(201).json({
            result: true,
            msg: 'Student added successfully',
            newStudent
        });

    } catch (error) {
        console.error('Add Student Error:', error);

        return res.status(500).json({
            result: false,
            msg: 'Internal Server Error'
        });
    }
};

exports.getAllStudents = async (req, res) => {
    try {
        const student = await Student.find().sort({ createdAt: -1 });
        return res.status(200).json({
            result: true,
            msg: 'Student Fetched Success',
            student
        })
    } catch (error) {
        return res.status(500).json({
            result: false,
            msg: 'Error Occured'
        })
    }
}

exports.getStudent = async (req, res) => {
    try {
        const { email } = req.query;
        const student = await Student.findOne({ email: email });
        if (!student) {
            return res.status(200).json({
                result: false,
                msg: 'Student Not Registered'
            })
        }
        return res.status(200).json({
            result: true,
            msg: 'Student Fetched Success',
            student
        })
    } catch (error) {
        return res.status(500).json({
            result: false,
            msg: 'Error Occured'
        })
    }
}

// exports.addBatch = async (req, res) => {
//     try {
//         const { module, batchName, startDate, endDate, timing, status, course, studentId } = req.body.form;

//         const batchExist = await Batch.findOne({ batchName: batchName });

//         if(batchExist){
//             return res.status(400).json({
//                 result: false,
//                 msg: "Batch is already exist Enter a new Batch name"
//             });
//         }

//         if (!studentId) {
//             return res.status(400).json({
//                 result: false,
//                 msg: "Student ID is missing"
//             });
//         }

//         const student = await Student.findById(studentId);

//         if (!student) {
//             return res.status(500).json({
//                 result: false,
//                 msg: 'Student Not Found'
//             })
//         }

//         const newBatch = await Batch.create({
//             course,
//             module,
//             batchName,
//             startDate,
//             endDate,
//             timing,
//             status
//         })

//         await Student.findByIdAndUpdate(
//             studentId,
//             {
//                 $set: {
//                     batchId: newBatch._id
//                 }
//             },
//             { new: true }
//         );

//         return res.status(200).json({
//             result: true,
//             msg: 'Batch Create Success',
//             batch: newBatch
//         })
//     }
//     catch (error) {
//         return res.status(500).json({
//             result: false,
//             msg: 'Error Occured'
//         })
//     }
// }


exports.addBatch = async (req, res) => {
    try {
        const {
            module,
            batchName,
            startDate,
            endDate,
            timing,
            status,
            course,
            studentId,
            existingBatchId
        } = req.body.form;

        // 1. Validate Student
        if (!studentId) {
            return res.status(400).json({
                result: false,
                msg: "Student ID is missing"
            });
        }

        const student = await Student.findById(studentId);

        if (!student) {
            return res.status(404).json({
                result: false,
                msg: "Student Not Found"
            });
        }

        let batch;

        // 2. Existing Batch Selected
        if (existingBatchId) {

            batch = await Batch.findById(existingBatchId);

            if (!batch) {
                return res.status(404).json({
                    result: false,
                    msg: "Selected Batch Not Found"
                });
            }

            // Only update student batchId
            await Student.findByIdAndUpdate(
                studentId,
                {
                    $set: {
                        batchId: batch._id
                    }
                }
            );

            return res.status(200).json({
                result: true,
                msg: "Existing Batch Assigned Successfully",
                batch
            });
        }

        // 3. New Batch Creation
        if (!batchName || !batchName.trim()) {
            return res.status(400).json({
                result: false,
                msg: "Batch Name is required"
            });
        }

        // Check duplicate batch name
        const batchExist = await Batch.findOne({
            batchName: batchName.trim()
        });

        if (batchExist) {
            return res.status(400).json({
                result: false,
                msg: "Batch already exists. Please select the existing batch or enter a new name."
            });
        }

        // 4. Create New Batch
        batch = await Batch.create({
            course,
            module,
            batchName: batchName.trim(),
            startDate,
            endDate,
            timing,
            status
        });

        // 5. Assign New Batch to Student
        await Student.findByIdAndUpdate(
            studentId,
            {
                $set: {
                    batchId: batch._id
                }
            }
        );

        return res.status(200).json({
            result: true,
            msg: "New Batch Created Successfully",
            batch
        });

    } catch (error) {

        // Handle duplicate key error
        if (error.code === 11000) {
            return res.status(400).json({
                result: false,
                msg: "Batch name already exists. Please enter a unique name."
            });
        }

        console.log("Add Batch Error:", error);

        return res.status(500).json({
            result: false,
            msg: "Error Occurred"
        });
    }
};


exports.getAllStudentWithBatches = async (req, res) => {
    try {
        const students = await Student.find().populate('batchId');

        const formattedData = [];

        students.forEach((student) => {

            student.batchId.forEach((batch) => {
                formattedData.push({
                    studentId: student._id,
                    studentName: student.name,
                    email: student.email,
                    phone: student.phone,
                    parentPhone: student.parentPhone,

                    batchId: batch._id,
                    batchName: batch.batchName,
                    course: batch.course,
                    module: batch.module,

                    startDate: batch.startDate,
                    endDate: batch.endDate,

                    timing: batch.timing,
                    status: batch.status
                });
            });

        });

        return res.status(200).json({
            result: true,
            msg: 'Batch Fetched Success',
            batches: formattedData
        })
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            result: false,
            msg: 'Error Occured'
        })
    }
}

exports.getAllBatches = async (req, res) => {
    try {
        const batches = await Batch.find();
        return res.status(200).json({
            result: true,
            msg: 'Batch Fetched Success',
            batch: batches
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            result: false,
            msg: 'Error Occured'
        })
    }
}