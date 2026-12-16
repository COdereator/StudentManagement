const bcrypt = require('bcryptjs')
const Student = require('../models/studentModels')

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

exports.addBatch = (req, res) => {
    try {
        const data = req.body;
        console.log(data);
        return res.status(200).json({
            result: true,
            msg: 'Batch Create Success',
        })
    }
    catch (error) {
        return res.status(500).json({
            result: false,
            msg: 'Error Occured'
        })
    }
}