const User = require('../models/userModels')

const mongoose = require('mongoose')

const connectDB = async () => {
    try {
        await mongoose.connect('mongodb+srv://priyanshuvsk20_db_user:AC1vvijNbUES5vya@cluster0.dqctivd.mongodb.net/');
        console.log('database connected success')
        await deleteStd();
    } catch (error) {
        console.log(error)
    } finally {
        await mongoose.disconnect();
    }
}

connectDB();

const deleteStd = async () => {
    try {
        const email = 'riya@gmail.com';

        const student = await User.findOneAndDelete({ email });

        console.log('Deleted Student:', student);

    } catch (error) {
        console.log(error.message);
    }
};