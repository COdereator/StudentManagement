const Attendance = require("../models/attendanceModels");

exports.postAttendance = async (req, res) => {
    try {
        const { date, batchTiming, students } = req.body.input;

        if (!date || !batchTiming || !students) {
            res.status(500).json({
                msg: 'Please fill all the details',
                result: false
            })
        }

        const existingAttendance = await Attendance.findOne({
            date,
            timing: batchTiming
        });

        if (existingAttendance) {
            return res.status(409).json({
                msg: "Attendance already marked",
                result: false
            });
        }

        await Attendance.create({
            date,
            timing: batchTiming, 
            students
        })

        return res.status(200).json({
            msg: 'Attendance Marked Success',
            result: true
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            msg: 'error occured',
            result: false
        })
    }
}

exports.getAllAttendance = () => {

}