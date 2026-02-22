const { v4: uuidv4 } = require('uuid');
// 🎯 [FIXED] เพิ่ม Evaluation, EvaluationMetric, และ Answer ในการ Import
const { InterviewSession, Question, Sequelize, Op, Evaluation, EvaluationMetric, Answer, sequelize } = require('../models'); 
const { io } = require('../server'); 
const { generateFeedbackAndNextQuestion, generateFinalSummary } = require('../services/geminiService'); 

const MAX_QUESTIONS = 5;
const PASSING_SCORE = 60; // 💡 กำหนดเกณฑ์ผ่านที่ 60%

// -------------------------------------------------------------
// 0. Helper Function: คำนวณคะแนนเฉลี่ย
// -------------------------------------------------------------
const calculateOverallScore = (questionAnalysis) => {
    if (!Array.isArray(questionAnalysis) || questionAnalysis.length === 0) return 0;
    
    let totalScore = 0;
    let totalCriteria = 0;
    let hasValidAnswer = false; 

    questionAnalysis.forEach(qa => {
        const answerText = (qa.userAnswer || '').toLowerCase().trim();
        const isSkippedOrBlank = (
            answerText === 'ไม่รู้' || 
            answerText === 'ไม่ทราบ' || 
            answerText === 'ขอผ่าน' ||
            answerText.split(' ').length <= 2 
        );

        if (!isSkippedOrBlank) {
            hasValidAnswer = true;
        }

        if (Array.isArray(qa.subScores)) {
            qa.subScores.forEach(scoreItem => {
                if (isSkippedOrBlank) {
                    totalScore += 0; 
                } else {
                    totalScore += scoreItem.score;
                }
                totalCriteria += 5; // คะแนนเต็มของแต่ละหัวข้อคือ 5
            });
        }
    });

    if (totalCriteria === 0) return 0;
    
    if (!hasValidAnswer) {
        return 0;
    }

    const maxPossibleScore = totalCriteria;
    return Math.round((totalScore / maxPossibleScore) * 100);
};

// -------------------------------------------------------------
// 1. Controller สำหรับเริ่มต้น Session (startInterview)
// -------------------------------------------------------------
const startInterview = async (req, res) => {
    const { positionId, jobTitle } = req.body; 
    const userId = req.user.id; 
    
    if (!positionId || !jobTitle) {
        return res.status(400).json({ message: 'Position ID and Job title are required.' });
    }

    try {
        const questions = await Question.findAll({
            where: { positionId: positionId }, 
            attributes: { exclude: ['createdAt', 'updatedAt'] },
            order: Sequelize.literal('RANDOM()'), 
            limit: MAX_QUESTIONS
        });
        
        if (!questions || questions.length === 0) {
            return res.status(404).json({ message: 'No questions found in the database for this position.' });
        }
        
        const newSessionId = uuidv4();
      await InterviewSession.create({
          userId: userId, 
          id: newSessionId, 
          positionId: positionId, 
          jobTitle: jobTitle, 
          selectedQuestions: questions, 
          currentQuestionIndex: 0, 
          status: 'IN_PROGRESS',
          history: [],
      });

        const firstQuestionData = questions[0];

        return res.status(201).json({
            sessionId: newSessionId, 
            questions: [{
                id: firstQuestionData.id,
                content: firstQuestionData.content,
                type: firstQuestionData.type,
                exampleAnswer: { short: firstQuestionData.exampleAnswerShort, long: firstQuestionData.exampleAnswerLong },
            }], 
            message: 'Interview session started successfully.'
        });

    } catch (error) {
        console.error("Error creating interview session:", error.message, error.stack);
        res.status(500).json({ message: `Server Error: Failed to start interview. (${error.message})` });
    }
};


// -------------------------------------------------------------
// 2. Controller สำหรับดึงคำถามแรก (getFirstQuestion)
// -------------------------------------------------------------
const getFirstQuestion = async (req, res) => {
    const { sessionId } = req.params;
    const userId = req.user.id;

    try {
        const session = await InterviewSession.findOne({
            where: { id: sessionId, userId: userId }
        });
        if (!session) return res.status(404).json({ message: 'Interview session not found or user mismatch.' });

        const currentQuestionIndex = session.currentQuestionIndex;
        const selectedQuestions = session.selectedQuestions;
        const initialQuestion = selectedQuestions?.[currentQuestionIndex];
        
        if (!initialQuestion) {
            return res.status(404).json({ message: 'No current question found in session data.' });
        }
        
        return res.json({
            questionId: initialQuestion.id, 
            question: initialQuestion.content,
            jobTitle: session.jobTitle, 
            history: session.history || [],
            questionNumber: currentQuestionIndex + 1,
            questionType: initialQuestion.type,
            exampleAnswer: {
                short: initialQuestion.exampleAnswerShort,
                long: initialQuestion.exampleAnswerLong
            },
        });

    } catch (error) {
        console.error("Error fetching first question:", error.message, error.stack);
        res.status(500).json({ message: `Server Error: Failed to fetch the first question. (${error.message})` });
    }
};

// -------------------------------------------------------------
// 3. Controller สำหรับส่งคำตอบและรับคำถาม/Feedback ถัดไป (sendAnswer)
// -------------------------------------------------------------
const sendAnswer = async (req, res) => {
    const { sessionId, answer, questionId } = req.body; 
    const userId = req.user.id;

    try {
        const session = await InterviewSession.findOne({
            where: { id: sessionId, userId: userId }
        });

        if (!session || session.status === 'COMPLETED') {
            return res.status(400).json({ message: 'Interview session not found or already completed.' });
        }

        let currentQuestionIndex = session.currentQuestionIndex;
        const selectedQuestions = session.selectedQuestions;
        const expectedQuestion = selectedQuestions[currentQuestionIndex];
        const receivedQuestionId = parseInt(questionId, 10);
        
        if (!expectedQuestion || receivedQuestionId !== expectedQuestion.id) {
             console.error(`[MISMATCH ERROR] Expected ID: ${expectedQuestion?.id}, Received ID: ${questionId}, Index: ${currentQuestionIndex}`);
             return res.status(400).json({ message: 'Mismatched question ID for the current step.' });
        }

        const currentHistory = session.history || [];
        const nextQuestionIndex = currentQuestionIndex + 1;
        let isLastAnswer = nextQuestionIndex >= selectedQuestions.length;
        
        let nextQuestionData = null; 
        if (!isLastAnswer) {
            nextQuestionData = selectedQuestions[nextQuestionIndex];
        }

        // 2. เรียก AI เพื่อประมวลผลคำตอบและให้ Feedback
        const result = await generateFeedbackAndNextQuestion(
            session.jobTitle, currentHistory, answer, nextQuestionData ? nextQuestionData.content : null
        );

        let updateStatus = session.status;
        let updateSummary = session.summaryData;
        let updateScore = session.overallScore; 
        let updateOverallStatus = session.overallStatus; 
        const newHistory = result.newHistory;

        if (isLastAnswer) {
            // 💡 ถ้าเป็นคำตอบสุดท้าย ให้สร้าง Summary และอัปเดตสถานะ
            const finalSummary = await generateFinalSummary(
                session.jobTitle, newHistory, selectedQuestions
            );
            
            if (!finalSummary || !finalSummary.questionAnalysis || finalSummary.questionAnalysis.length === 0) {
                console.error(`[AI Error] generateFinalSummary returned invalid data for session ${sessionId}`);
                throw new Error('Failed to generate a valid final summary from AI service.');
            }

            // ⭐️ คำนวณคะแนนและสถานะ
            const score = calculateOverallScore(finalSummary.questionAnalysis);
            updateScore = score;
            updateOverallStatus = score >= PASSING_SCORE ? 'PASS' : 'FAIL';

            updateSummary = finalSummary;
            updateStatus = 'COMPLETED';

            // ⭐️ [NEW CRITICAL LOGIC]: บันทึก Evaluation/Metric ลง DB ⭐️
            try {
                // ใช้ sequelize.transaction เพื่อความมั่นคงของข้อมูล
                await sequelize.transaction(async (t) => {
                    const questionsAnalysis = finalSummary.questionAnalysis || [];
                    
                    for (const qa of questionsAnalysis) {
                        // 💡 เราไม่สามารถใช้ answerId ได้ตรงๆ เพราะ Session นี้มีหลายคำตอบ 
                        // เราจะบันทึก Evaluation/Metric โดยผูกกับ SessionId และ QuestionId แทน

                        // 1. บันทึก Evaluation (คะแนนรวมของคำตอบรายข้อ)
                        const newEvaluation = await Evaluation.create({
                            userId: userId, 
                            overallScore: qa.overallScore, // คะแนนรวมของคำถามนั้นๆ (จาก finalSummary)
                            aiFeedbackSummary: qa.aiFeedback, 
                            sessionId: sessionId, // 🎯 ผูกกับ Session นี้
                            questionId: qa.questionId, // 🎯 ผูกกับ Question ID ของคำถามนั้น
                            // ถ้า Model Evaluation มี Field เหล่านี้
                        }, { transaction: t });

                        const evaluationId = newEvaluation.id;

                        // 2. บันทึก EvaluationMetric (คะแนนรายเกณฑ์)
                        if (qa.subScores && Array.isArray(qa.subScores)) {
                            const metricRecords = qa.subScores.map(scoreItem => ({
                                evaluationId: evaluationId,
                                metricName: scoreItem.criteria,
                                metricScore: scoreItem.score,
                                metricDetailFeedback: scoreItem.detail || null, 
                            }));
                            await EvaluationMetric.bulkCreate(metricRecords, { transaction: t });
                        }
                    }
                });
                console.log(`[SUCCESS] Evaluation records created for Session ${sessionId}`);

            } catch (dbError) {
                console.error(`[DB ERROR] Failed to record Evaluation/Metric for session ${sessionId}:`, dbError.message, dbError.stack);
                // ปล่อยให้ Session จบสถานะ COMPLETED แต่ข้อมูล Evaluation/Metric จะหายไป (Rollback)
            }
        }

        // 3. อัปเดต Session ใน DB
        await session.update({
            status: updateStatus,
            summaryData: updateSummary,
            history: newHistory,
            currentQuestionIndex: nextQuestionIndex,
            overallScore: updateScore, 
            overallStatus: updateOverallStatus,
        });

        // 4. ส่งข้อมูลสรุปผ่าน WebSocket ทันทีเมื่อประมวลผลเสร็จสิ้น
        if (isLastAnswer) {
            if (io && session.id) {
                io.to(session.id).emit('analysisComplete', updateSummary);
            }
            
            return res.json({
                isCompleted: true,
                questionNumber: selectedQuestions.length,
            });
        }
        
        // 5. ส่งคำถามถัดไป
        res.json({
            isCompleted: false,
            feedback: result.feedback,
            nextQuestion: nextQuestionData.content,
            newHistory: newHistory,
            questionNumber: nextQuestionIndex + 1,
            exampleAnswer: {
                short: nextQuestionData.exampleAnswerShort,
                long: nextQuestionData.exampleAnswerLong
            },
            questionId: nextQuestionData.id,
        });

    } catch (error) {
        console.error("Error processing answer:", error.message, error.stack);
        res.status(500).json({ message: `Server Error: Cannot process answer. (${error.message})` });
    }
};

// -------------------------------------------------------------
// 4. Controller สำหรับดึง Summary
// -------------------------------------------------------------
const getInterviewSummary = async (req, res) => {
    console.log(`[DEBUG] กำลังเรียกใช้ 'getInterviewSummary' (เวอร์ชันใหม่) สำหรับ Session: ${req.params.sessionId}`);

    const { sessionId } = req.params;
    const userId = req.user.id;

    try {
        const session = await InterviewSession.findOne({
            where: { id: sessionId, userId: userId }, 
        });

        if (!session) {
            console.log("[DEBUG] ไม่พบ Session (404).");
            return res.status(404).json({ message: 'Interview session not found.' });
        }

        // Case 1: ยังประมวลผลไม่เสร็จ
        if (session.status !== 'COMPLETED') {
            console.log(`[DEBUG] สถานะยังไม่ COMPLETED (เป็น ${session.status}). ส่ง 202.`);
            return res.status(202).json({ message: 'Interview is still being processed.' });
        }

        // Case 2: เสร็จแล้ว แต่ข้อมูล summaryData หาย (Bug ที่เราพยายามแก้)
        if (!session.summaryData) {
            console.log("[DEBUG] สถานะ COMPLETED แต่ summaryData เป็น NULL. ส่ง 500.");
            console.error(`[Data Error] Session ${sessionId} is COMPLETED but has no summaryData.`);
            return res.status(500).json({ message: 'Data Error: Summary data is missing for this completed session.' });
        }

        // Case 3: สำเร็จ
        console.log("[DEBUG] สถานะ COMPLETED และข้อมูลถูกต้อง. ส่ง 200 (สำเร็จ).");
        res.status(200).json({ 
            sessionId: session.id,
            jobTitle: session.jobTitle, 
            summary: session.summaryData, // ⭐️ Key ที่ Frontend ต้องการ
            status: session.status
        });
    } catch (error) {
        console.log(`[DEBUG] เกิด Crash ใน getInterviewSummary: ${error.message}`);
        console.error("Error fetching interview summary:", error.message, error.stack);
        res.status(500).json({ message: `Server Error: Failed to fetch summary. (${error.message})` });
    }
};

// -------------------------------------------------------------
// 5. Exports
// -------------------------------------------------------------
module.exports = {
    startInterview,
    getFirstQuestion,
    sendAnswer,
    getInterviewSummary,
};