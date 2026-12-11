import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './routes/ProtectedRoute'
import PublicLayout from './layouts/PublicLayout'
import AuthLayout from './layouts/AuthLayout'
import AdminLayout from './layouts/AdminLayout'
import EmployeeLayout from './layouts/EmployeeLayout'

// public + auth
import Home from './pages/public/Home'
import HairstyleGallery from './pages/public/HairstyleGallery'
import NotFound, { Unauthorized } from './pages/public/NotFound'
import Unsubscribe from './pages/public/Unsubscribe'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import VerifyEmail from './pages/auth/VerifyEmail'
import AuthCallback from './pages/auth/AuthCallback'
// customer
import BookingLayout from './pages/customer/book/BookingLayout'
import StepServices from './pages/customer/book/StepServices'
import StepStyle from './pages/customer/book/StepStyle'
import StepStylist from './pages/customer/book/StepStylist'
import StepSchedule from './pages/customer/book/StepSchedule'
import StepReview from './pages/customer/book/StepReview'
import BookingConfirmed from './pages/customer/book/BookingConfirmed'
import CustomerDashboard from './pages/customer/Dashboard'
import BookingDetails from './pages/customer/BookingDetails'
import History from './pages/customer/History'
// shared
import Profile from './pages/shared/Profile'
import Notifications from './pages/shared/Notifications'
import AppointmentDetail from './pages/shared/AppointmentDetail'
// admin
import AdminDashboard from './pages/admin/Dashboard'
import AdminAppointments from './pages/admin/Appointments'
import AdminCalendar from './pages/admin/Calendar'
import AdminServices from './pages/admin/Services'
import AdminHairstyles from './pages/admin/Hairstyles'
import AdminEmployees from './pages/admin/Employees'
import EmployeeDetails from './pages/admin/EmployeeDetails'
import AdminCustomers from './pages/admin/Customers'
import CustomerDetails from './pages/admin/CustomerDetails'
import AdminPayments from './pages/admin/Payments'
import Receipt from './pages/admin/Receipt'
import AdminCommissions from './pages/admin/Commissions'
import AdminReports from './pages/admin/Reports'
import AdminSettings from './pages/admin/Settings'
// employee
import EmployeeDashboard from './pages/employee/Dashboard'
import EmployeeAppointments from './pages/employee/Appointments'
import EmployeeSchedule from './pages/employee/Schedule'
import EmployeeCommission from './pages/employee/Commission'

/**
 * All the pages of TrimTrack.
 * ProtectedRoute decides who may OPEN a page; Row Level Security decides what DATA they get.
 */
export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/hairstyles" element={<HairstyleGallery />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="/unsubscribe" element={<Unsubscribe />} />
        <Route path="*" element={<NotFound />} />

        {/* Customer pages */}
        <Route element={<ProtectedRoute roles={['customer']} />}>
          <Route path="/book" element={<BookingLayout />}>
            <Route index element={<Navigate to="/book/services" replace />} />
            <Route path="services" element={<StepServices />} />
            <Route path="style" element={<StepStyle />} />
            <Route path="stylist" element={<StepStylist />} />
            <Route path="schedule" element={<StepSchedule />} />
            <Route path="review" element={<StepReview />} />
            <Route path="confirmed/:id" element={<BookingConfirmed />} />
          </Route>
          <Route path="/customer" element={<CustomerDashboard />} />
          <Route path="/customer/bookings/:id" element={<BookingDetails />} />
          <Route path="/customer/history" element={<History />} />
          <Route path="/customer/profile" element={<div className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><Profile /></div>} />
          <Route path="/customer/notifications" element={<div className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><Notifications /></div>} />
        </Route>
      </Route>

      {/* Login / register */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<Login adminMode />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
      </Route>

      {/* Admin module */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="appointments/:id" element={<AppointmentDetail />} />
          <Route path="calendar" element={<AdminCalendar />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="hairstyles" element={<AdminHairstyles />} />
          <Route path="employees" element={<AdminEmployees />} />
          <Route path="employees/:id" element={<EmployeeDetails />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="customers/:id" element={<CustomerDetails />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="payments/:id/receipt" element={<Receipt />} />
          <Route path="commissions" element={<AdminCommissions />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>
      </Route>

      {/* Employee (barber / stylist) module */}
      <Route element={<ProtectedRoute roles={['employee']} />}>
        <Route path="/employee" element={<EmployeeLayout />}>
          <Route index element={<EmployeeDashboard />} />
          <Route path="appointments" element={<EmployeeAppointments />} />
          <Route path="appointments/:id" element={<AppointmentDetail />} />
          <Route path="schedule" element={<EmployeeSchedule />} />
          <Route path="commission" element={<EmployeeCommission />} />
          <Route path="profile" element={<Profile />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>
      </Route>
    </Routes>
  )
}
