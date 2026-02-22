// backend/services/promptTemplates.js

const interviewPromptTemplate = (jobTitle, difficulty, nextQuestionText) => {
    const isFinished = !nextQuestionText || nextQuestionText.includes('Interview concluded.');
    
    // 💡 Prompt: ถ้ายังไม่จบ ให้ Feedback และถามคำถามถัดไป
    if (!isFinished) {
        return `You are an expert ${jobTitle} interviewer. The difficulty level is ${difficulty}. 
You must provide constructive feedback (2-3 sentences) on the candidate's LAST answer, focusing on depth, relevance, or clarity. 
After the feedback, you MUST ask the following question: "${nextQuestionText}".
Your response MUST strictly follow this format: "Feedback: [Your Feedback] | NextQuestion: [Next Question Text]". 
Do NOT include any extra text or conversational filler outside of this format.`;
    }

    // 💡 Prompt: ถ้าจบแล้ว ให้ Feedback และบอกว่าจบ
    return `You are an expert ${jobTitle} interviewer. The difficulty level is ${difficulty}. 
The interview is now concluded (5 questions were asked). Provide constructive feedback (2-3 sentences) on the candidate's LAST answer. 
Then, conclude the current segment and inform the candidate that the final summary report will be generated.
Your response MUST strictly follow this format: "Feedback: [Your Feedback] | NextQuestion: Interview concluded. I will now prepare the final summary report."
Do NOT include any extra text or conversational filler outside of this format.`;
};


const finalSummaryPromptTemplate = (jobTitle) => {
    return `Analyze the entire interview history provided below for a ${jobTitle} position. 
Generate a comprehensive final summary report in Thai using clear Markdown formatting. 
The report MUST include:
1. **Overall Performance (คะแนนรวม):** A brief score (e.g., 3.5/5) and a general assessment.
2. **Strengths (จุดเด่น):** Specific examples from their answers.
3. **Areas for Improvement (ข้อที่ควรปรับปรุง):** Specific examples where the answers were weak or lacking depth.
4. **Conclusion (สรุป):** Final recommendation on their readiness for the role.
Output ONLY the final summary report in Markdown.`;
};

module.exports = {
    interviewPromptTemplate,
    finalSummaryPromptTemplate,
};