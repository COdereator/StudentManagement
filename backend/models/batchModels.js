
const mongoose = require('mongoose');

const batchSchema = mongoose.Schema({

    email: {
        type: String,
        required: true
    },

    course: {
        type: String,
        required: true
    },

    module: {
        type: String,
        required: true
    },

    batchName: {
        type: String,
        required: true
    },

    startDate: {
        type: Date,
        required: true
    },

    endDate: {
        type: Date,
        required: true
    },

    timing: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ['Upcoming', 'Ongoing', 'Completed'],
        default: 'Upcoming'
    }

}, { timestamps: true });

const Batch = mongoose.model('Batch', batchSchema);

module.exports = Batch;
