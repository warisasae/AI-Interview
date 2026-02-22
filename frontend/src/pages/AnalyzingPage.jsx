import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, RotateCw, Loader2 } from 'lucide-react';
import { startPoll } from '../services/apiService'; // Assuming startPoll handles 202 status correctly

const POLL_INTERVAL = 5000; // 5 seconds
const MAX_POLL_ATTEMPTS = 15; // 75 seconds total

const AnalyzingPage = () => {
    // ⭐️ [Revised] Check both possible parameter names from the URL
    // Your Routes should determine which parameter is actually present.
    const { sessionId, analysisId } = useParams(); 
    const navigate = useNavigate();

    const [statusMessage, setStatusMessage] = useState("กำลังประมวลผลผลลัพธ์...");
    const [error, setError] = useState(null);
    const [isRetrying, setIsRetrying] = useState(false);

    // ⭐️ [Revised] Determine the type and the actual ID to use
    const identifier = analysisId || sessionId; // 👈 [แก้ไข] ให้ analysisId มาก่อน
    const analysisType = analysisId ? 'single' : 'session';

    const startPolling = useCallback(async (maxAttempts) => {
        if (!identifier) {
            setError('ไม่สามารถเริ่มการวิเคราะห์ได้: ไม่พบ Session ID หรือ Analysis ID ใน URL');
            return;
        }

        setError(null);
        setStatusMessage("กำลังประมวลผลผลลัพธ์...");
        setIsRetrying(true);

        try {
            console.log(`[PollingService] Starting polling for ${analysisType} ID: ${identifier}, Max Attempts: ${maxAttempts}`);

            // ⭐️ [Revised] Use the CORRECT polling endpoint consistently
            const endpoint = analysisType === 'single'
                ? `/api/analysis/summary/${identifier}`   // 👈 Endpoint สำหรับคำถามเดียว
                : `/api/interview/${identifier}/summary`; // 👈 Endpoint สำหรับ Session

            // We assume startPoll stops when statusCheck returns true (i.e., status 200)
            // It might return the response body { status: 'completed', ... } or just resolve.
            await startPoll({
                url: endpoint,
                interval: POLL_INTERVAL,
                maxAttempts: maxAttempts,
                // Check for status 200 (Completed) from our backend endpoint
                statusCheck: (res) => res.status === 200 && res.data?.status?.toUpperCase() === 'COMPLETED',
                // Handle 202 (Processing) - startPoll should implicitly continue on non-200 or if statusCheck is false
            });

            console.log(`[PollingService] Analysis complete for ID: ${identifier}. Navigating...`);

            // ⭐️ [Revised] Navigate to the correct summary page based on type
            // Let the SummaryPage fetch its own data.
            const navigationPath = analysisType === 'single'
                ? `/analysis-result/${identifier}`   // Path for single question summary
                : `/interview/${identifier}/summary`; // Path for session summary

            navigate(navigationPath, { replace: true }); // No need to pass state, SummaryPage will fetch

        } catch (err) {
            console.error("Polling Failed or Timed out (Check Backend Status):", err);
            // Handle specific error messages if the backend provides them
            let specificError = err.response?.data?.message || err.message; 
            const errMsg = specificError.includes('Timeout') || maxAttempts > 0 && err.message.includes('attempts') // Check if it's a timeout error
                ? `การประมวลผลล้มเหลว/หมดเวลา (${MAX_POLL_ATTEMPTS} ครั้ง)`
                : specificError; // Show specific backend error or generic message
                
            setError(errMsg);
            setStatusMessage('เกิดข้อผิดพลาดในการวิเคราะห์');
        } finally {
            setIsRetrying(false);
        }
    // ⭐️ [Revised] Update dependencies
    }, [identifier, analysisType, navigate]); 

    useEffect(() => {
        if (identifier) {
            startPolling(MAX_POLL_ATTEMPTS);
        } else {
             // Handle case where neither sessionId nor analysisId is present
             setError('ไม่พบ ID สำหรับการวิเคราะห์ใน URL');
        }
    // ⭐️ [Revised] Update dependencies
    }, [startPolling, identifier]);


    // Handler for the retry button
    const handleRetry = () => {
        if (isRetrying) return;
        // Retry indefinitely or just once? Let's try polling again with max attempts
        startPolling(MAX_POLL_ATTEMPTS); 
    };

    // --- JSX for Error State (No changes needed) ---
    if (error) {
        return (
            <div className="min-h-screen bg-red-50 flex flex-col justify-center items-center text-center p-4 font-sans">
                <AlertTriangle className="w-16 h-16 text-red-500 mb-6" />
                <h1 className="text-3xl font-bold text-red-800">เกิดข้อผิดพลาดในการวิเคราะห์</h1>
                <p className="text-red-600 mt-4 text-lg">
                    {error}
                </p>
                <button
                    onClick={handleRetry}
                    className="mt-6 bg-purple-600 text-white py-2 px-6 rounded-lg shadow-md hover:bg-purple-700 transition flex items-center disabled:bg-gray-400"
                    disabled={isRetrying}
                >
                    {isRetrying ? (
                        <>
                            <RotateCw className="w-4 h-4 mr-2 animate-spin" /> 
                            กำลังพยายาม...
                        </>
                    ) : (
                         // Changed text slightly
                        "ลองตรวจสอบสถานะอีกครั้ง"
                    )}
                </button>
            </div>
        );
    }
    
    // --- JSX for Loading State (No changes needed) ---
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center text-center p-4 font-sans">
            <div className="max-w-md">
                <div className="flex justify-center items-center mb-6">
                    <Loader2 className="animate-spin h-16 w-16 text-purple-500" />
                </div>
                <h1 className="text-3xl font-bold text-slate-800">
                    การสัมภาษณ์เสร็จสมบูรณ์!
                </h1>
                <p className="text-slate-600 mt-4 text-lg">
                    {statusMessage}
                </p>
            </div>
        </div>
    );
};

export default AnalyzingPage;