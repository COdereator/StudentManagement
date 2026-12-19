const mongoose = require('mongoose')

const studentModel = mongoose.Schema({
    name :{
        type : String,
        require: true
    },
    email : {
        type : String, 
        require : true
    },
    password : {
        type : String, 
        require : true
    },
    courses : {
        type : [String],
        require : true
    },
    phone : {
        type : String,
        require: true
    },
    parentPhone : {
        type : String,
        require: true
    },
    batchId: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Batch',
        default: []
    }]
}, { timestamp : true })

const Student = mongoose.model('Student', studentModel)
module.exports = Student