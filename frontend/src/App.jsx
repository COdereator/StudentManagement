import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import AuthRoutes from './components/AuthRoutes'
import TeacherDashboard from './pages/TeacherDashboard'
import StudentDashboard from './pages/StudentDashboard'

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {/* <Route path='/dashboard' element={<AuthRoutes><TeacherDashboard /></AuthRoutes>} /> */}
      <Route path='/dashboard' element={<TeacherDashboard />} />
      <Route path='/sdashboard' element={<AuthRoutes><StudentDashboard /></AuthRoutes>} />
    </Routes>
  )
}

export default App
