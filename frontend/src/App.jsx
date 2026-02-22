// frontend/src/App.jsx
import React from 'react';
// ⭐️ [แก้ไข] ไม่ต้องใช้ BrowserRouter เพราะ main.jsx มีให้แล้ว
import { Routes, Route, Navigate } from 'react-router-dom';

// --- Guards ---
import PrivateRoute from './components/PrivateRoute.jsx'; 
import AdminRoute from './components/AdminRoute.jsx'; // ⭐️ 1. Import AdminRoute

// --- Pages ---
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AuthCallbackPage from './pages/AuthCallbackPage.jsx'; 
import StartLandingPage from './pages/StartLandingPage.jsx';
import JobCategoryPage from './pages/JobCategoryPage.jsx';
import JobPositionPage from './pages/JobPositionPage.jsx';
import StartInterviewPage from './pages/StartInterviewPage.jsx';
import InterviewPage from './pages/InterviewPage.jsx';
import AnalyzingPage from './pages/AnalyzingPage.jsx';
import SummaryPage from './pages/SummaryPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx'; // ⭐️ (แก้ไขชื่อให้ตรง)
import QuestionBankPage from './pages/QuestionBankPage.jsx'; 
import SingleQuestionInterviewPage from './pages/SingleQuestionInterviewPage.jsx';
import UserFeedbackForm from './pages/UserFormFeedback.jsx';
import CareerPathExplorer from './pages/CareerPathExplorer.jsx';

// --- Admin Pages ---
import AdminLayout from './components/admin/AdminLayout.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import UserManagement from './pages/admin/UserManagement.jsx';
import QuestionManagement from './pages/admin/QuestionManagement.jsx';
import JobPositionManagement from './pages/admin/JobPositionManagement.jsx';
import AnswerAnalysis from "./pages/admin/AnswerAnalysis.jsx";
import CareerInfo from "./pages/admin/CareerInfo.jsx";
import FeedbackManagement from './pages/admin/FeedbackManagement.jsx';


function App() {
    return (
        <Routes>
            {/* --- Public Routes --- */}
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            {/* --- User Protected Routes --- */}
            <Route element={<PrivateRoute />}>
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/start-landing" element={<StartLandingPage />} />
                <Route path="/category" element={<JobCategoryPage />} />
                <Route path="/select-position" element={<JobPositionPage />} />
                <Route path="/start-interview" element={<StartInterviewPage />} />
                <Route path="/interview/:sessionId" element={<InterviewPage />} />
                <Route path="/interview/:sessionId/analyzing" element={<AnalyzingPage />} />
                <Route path="/interview/:sessionId/summary" element={<SummaryPage />} />
                <Route path="/question-bank/:role" element={<QuestionBankPage />} />
                <Route path="/interview/single-question/:questionId" element={<SingleQuestionInterviewPage />} />
                <Route path="/analysis-result/:analysisId" element={<SummaryPage />} /> 
                <Route path="/analysis/:analysisId/analyzing" element={<AnalyzingPage />} />
                <Route path="/career" element={<CareerPathExplorer />} />
                <Route path="/feedback" element={<UserFeedbackForm />} />
            </Route>

            {/* --- ⭐️⭐️ Admin Protected Routes ⭐️⭐️ --- */}
            <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                    {/* path="/admin" จะแสดง Dashboard เป็นหน้าแรก */}
                    <Route index element={<AdminDashboard />} /> 
                    
                    {/* path="/admin/user-management" */}
                    <Route path="users" element={<UserManagement />} />
                    
                    {/* path="/admin/job-position" */}
                    <Route path="positions" element={<JobPositionManagement />} />
                    
                    {/* path="/admin/question-management" */}
                    <Route path="questions" element={<QuestionManagement />} />
                    
                    {/* path="/admin/answer-analysis" */}
                    <Route path="analysis" element={<AnswerAnalysis />} />
                    
                    {/* path="/admin/career-info" */}
                    <Route path="career" element={<CareerInfo />} />
                    
                    {/* path="/admin/feedback" */}
                    <Route path="feedback" element={<FeedbackManagement />} />
                </Route>
            </Route>

            {/* --- Fallback Route for 404 Not Found --- */}
            <Route 
                path="*" 
                element={<div className="text-center p-20 text-xl font-semibold text-red-500">404 Not Found</div>} 
            />
        </Routes>
    );
}

export default App;