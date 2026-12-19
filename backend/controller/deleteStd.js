const Student = require('../models/studentModels')

const mongoose = require('mongoose')

const connectDB = async () => {
    try {
        await mongoose.connect('mongodb+srv://priyanshuvsk20_db_user:AC1vvijNbUES5vya@cluster0.dqctivd.mongodb.net/');
        console.log('database connected success')
        await getAllStudent();
    } catch (error) {
        console.log(error)
    } finally {
        await mongoose.disconnect();
    }
}

connectDB();

// const deleteStd = async () => {
//     try {
//         const email = 'riya@gmail.com';

//         const student = await User.findOneAndDelete({ email });

//         console.log('Deleted Student:', student);

//     } catch (error) {
//         console.log(error.message);
//     }
// };

const getAllStudent = async () => {
    try {
        const students = await Student.find({
            batchId : '6b26422286e03651734d284e'
        })

        console.log(students);
        
    } catch (error) {
        console.log(error.message);
    }   
}


























