
const mongoose = require('mongoose');

const batchSchema = mongoose.Schema({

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
        enum: ['Ongoing', 'Completed'],
        default: 'Upcoming'
    }

}, { timestamps: true });

// batchSchema.pre('validate', function (next) {
//     if (this.startDate && this.endDate && this.endDate <= this.startDate) {
//         this.invalidate('endDate', 'End date must be after start date');
//     }
//     next();
// });

const Batch = mongoose.model('Batch', batchSchema);

module.exports = Batch;
