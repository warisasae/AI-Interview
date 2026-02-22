const { GoogleGenAI } = require('@google/genai');

// 💡 1. ตรวจสอบ API Key ก่อนใช้งาน
const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in environment variables. Please check your .env file.");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

// -------------------------------------------------------------
// 0. Helper Function: แปลง History (ไม่มีการแก้ไข)
// -------------------------------------------------------------
const convertHistoryToGeminiFormat = (history) => {
    if (!Array.isArray(history)) return [];

    return history.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content || '' }]
    }));
};

// -------------------------------------------------------------
// 1. สร้างคำถามแรก (generateFirstQuestion)
// -------------------------------------------------------------
exports.generateFirstQuestion = async (jobTitle, initialQuestionText) => {
    const systemPrompt = `คุณคือผู้สัมภาษณ์มืออาชีพสำหรับตำแหน่ง ${jobTitle} หน้าที่ของคุณคือถามคำถามที่ระบุให้เท่านั้น ห้ามเพิ่มคำทักทาย, บทนำ, หรือข้อความอื่นใด`;
    const userPrompt = `คำถามที่คุณต้องถามคือ: "${initialQuestionText}"`;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            config: {
                systemInstruction: systemPrompt,
                temperature: 0.1,
            },
        });

        const fullResponseText = response.text.trim();
        const newHistory = [{ role: 'assistant', content: fullResponseText }];

        return {
            nextQuestion: fullResponseText,
            newHistory: newHistory
        };

    } catch (error) {
        console.error("Gemini Service Error (generateFirstQuestion):", error.message);
        throw new Error(`Failed to generate initial question from Gemini. (${error.message})`);
    }
};

// -------------------------------------------------------------
// 2. ไปคำถามถัดไป (generateFeedbackAndNextQuestion) - Logic สำหรับ Session ต่อเนื่อง
// -------------------------------------------------------------
exports.generateFeedbackAndNextQuestion = async (jobTitle, history, userAnswer, nextQuestionText) => {
    // 💡 NOTE: ฟังก์ชันนี้ถูกใช้เพื่อจัดการ History และส่งคำถามถัดไปเท่านั้น (ไม่เรียก AI)
    const safeHistory = Array.isArray(history) ? history : [];

    const newHistory = [
        ...safeHistory,
        { role: 'user', content: userAnswer },
        ...(nextQuestionText ? [{ role: 'assistant', content: nextQuestionText }] : [])
    ];

    return Promise.resolve({
        feedback: null, // ไม่มี Feedback ในขั้นตอนนี้
        nextQuestion: nextQuestionText, // ส่งคำถามถัดไปจาก DB กลับไป
        newHistory: newHistory
    });
};


// -------------------------------------------------------------
// 3. สรุปผลการสัมภาษณ์ (generateFinalSummary) - Logic สำหรับ Multi-Session
// -------------------------------------------------------------

// 💡 JSON Schema ที่ AI ต้องตอบกลับ (สำหรับวิเคราะห์รายข้อ)
const finalSummarySchema = {
    type: 'object',
    properties: {
        overallSummary: { type: 'string', description: 'สรุปประสิทธิภาพโดยรวมของผู้สมัครในรูปแบบ Markdown เป็นภาษาไทย' },
        questionAnalysis: {
            type: 'array',
            description: 'การวิเคราะห์แบบรายข้อเป็นภาษาไทย',
            items: {
                type: 'object',
                properties: {
                    questionNumber: { type: 'number' },
                    questionText: { type: 'string' },
                    userAnswer: { type: 'string' },
                    type: { type: 'string', description: 'ประเภทของคำถาม (เช่น technical, behavioral)' },
                    subScores: {
                        type: 'array',
                        description: 'คะแนนย่อย 5 ด้านสำหรับคำตอบนี้',
                        items: {
                            type: 'object',
                            properties: {
                                criteria: { type: 'string' }, // "โครงสร้างการตอบ", "ความมั่นใจ", etc.
                                score: { type: 'number' },
                                comment: { type: 'string' }
                            },
                            required: ['criteria', 'score', 'comment']
                        }
                    },
                    strengths: { type: 'array', items: { type: 'string' } },
                    improvements: { type: 'array', items: { type: 'string' } },
                    aiRecommendation: { type: 'string' },
                    suggestedAnswer: { 
                        type: 'string',
                        description: 'คำตอบที่ดีกว่าของผู้สมัคร'
                    }, 
                    suggestedImprovements: {
                        type: 'string',
                        description: 'คำแนะนำสั้นๆ เพื่อปรับปรุงคำตอบของผู้ใช้โดยตรง เช่น ควรเพิ่มคีย์เวิร์ดอะไร หรือปรับเปลี่ยนสำนวนการพูดอย่างไรให้ดีขึ้น ไม่ใช่การเขียนคำตอบใหม่ทั้งหมด'
                    }
                },
                required: ['questionNumber', 'questionText', 'userAnswer', 'type', 'subScores', 'strengths', 'improvements', 'aiRecommendation', 'suggestedImprovements', 'suggestedAnswer']
            }
        }
    },
    required: ['overallSummary', 'questionAnalysis']
};

exports.generateFinalSummary = async (jobTitle, fullHistory, answeredQuestions) => {
    // โค้ดเดิม...
    const conversationText = fullHistory.map(msg =>
        `${msg.role === 'user' ? 'ผู้สมัคร' : 'ผู้สัมภาษณ์'}: ${msg.content}`
    ).join('\n---\n');

    const questionsWithType = answeredQuestions.map((q, index) =>
        `Q${index + 1}: (ประเภท: ${q.type}) ${q.content || q.text}`
    ).join('\n');

    const systemPrompt = `คุณคือผู้เชี่ยวชาญด้านการวิเคราะห์ทรัพยากรบุคคล (HR Analyst) กำลังตรวจสอบการสัมภาษณ์สำหรับตำแหน่ง ${jobTitle}
        วิเคราะห์บทสนทนาต่อไปนี้อย่างละเอียด และตอบกลับเป็น JSON object **ที่เป็นภาษาไทยทั้งหมดเท่านั้น** ห้ามมีข้อความอื่นใดนอกเหนือจาก JSON

        คำถามที่ใช้ในการสัมภาษณ์:
        ${questionsWithType}

        สำหรับแต่ละคำถามในการสัมภาษณ์ ให้ทำการวิเคราะห์เป็นภาษาไทยดังนี้:
        1. ให้คะแนนใน 5 หัวข้อย่อย ได้แก่ "โครงสร้างการตอบ", "ความมั่นใจ", "ความลึกเชิงเทคนิค", "ความเกี่ยวข้อง", และ "การใช้ศัพท์เฉพาะทาง" โดยให้คะแนนเต็ม 5
        2. ระบุ "จุดแข็ง" และ "จุดที่ควรปรับปรุง" ในคำตอบ
        3. ให้ "คำแนะนำจาก AI"
        4. สร้าง "suggestedImprovements" (แนวทางการปรับปรุงคำตอบ): ให้วิเคราะห์คำตอบของผู้สมัครโดยตรง... ห้ามเขียนคำตอบใหม่ทั้งหมด
        5. สร้าง "suggestedAnswer" (คำตอบที่ดีกว่า) โดยมีเงื่อนไขดังนี้: - หากคำตอบของผู้สมัคร (userAnswer) คือ "ไม่รู้", "ไม่ทราบ", "ขอผ่าน" หรือมีคำสั้นเกินไป (< 5 คำ) ให้สร้าง คำตอบตัวอย่างที่เป็นมืออาชีพ... - หากคำตอบของผู้สมัครเป็นคำตอบปกติ: ให้สร้างคำตอบที่ดีที่สุดที่สมบูรณ์และเป็นมาตรฐาน

        สุดท้าย ให้เขียน "สรุปผลโดยรวม" ของผู้สมัคร
        ผลลัพธ์ทั้งหมดของคุณต้องเป็นไปตาม JSON Schema ที่กำหนดไว้อย่างเคร่งครัด

        --- บทสนทนา ---
        ${conversationText}
        --------------------
    `;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [{ role: 'user', parts: [{ text: "โปรดวิเคราะห์บทสนทนาการสัมภาษณ์นี้" }] }],
            config: {
                systemInstruction: systemPrompt,
                temperature: 0.3,
                responseMimeType: "application/json",
                responseSchema: finalSummarySchema,
            },
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        console.error("Gemini Service Error (generateFinalSummary):", error.message);
        throw new Error(`Failed to generate final summary from Gemini. (${error.message})`);
    }
};

// -------------------------------------------------------------
// 4. 🎯 [ใหม่] ฟังก์ชันวิเคราะห์คำถามเดี่ยว (generateSingleAnalysis)
// -------------------------------------------------------------

exports.generateSingleAnalysis = async (questionText, userAnswer, type) => {
    // 💡 Logic นี้จะเหมือนกับ generateFinalSummary แต่ปรับให้เหมาะกับ 1 คำถาม
    
    // 1. สร้าง JSON Structure สำหรับ 1 คำถาม
    const systemPrompt = `คุณคือผู้เชี่ยวชาญด้านการวิเคราะห์ทรัพยากรบุคคล (HR Analyst) กำลังวิเคราะห์คำตอบคำถามสัมภาษณ์ข้อเดียว (ประเภท: ${type}) 
        วิเคราะห์คำถามและคำตอบต่อไปนี้อย่างละเอียด และตอบกลับเป็น JSON object **ที่เป็นภาษาไทยทั้งหมดเท่านั้น** ห้ามมีข้อความอื่นใดนอกเหนือจาก JSON

        คำถาม: ${questionText}
        คำตอบของผู้สมัคร: ${userAnswer}

        สำหรับคำตอบนี้ ให้ทำการวิเคราะห์เป็นภาษาไทยดังนี้:
        1. ให้คะแนนใน 5 หัวข้อย่อย ("โครงสร้างการตอบ", "ความมั่นใจ", "ความลึกเชิงเทคนิค", "ความเกี่ยวข้อง", "การใช้ศัพท์เฉพาะทาง") โดยให้คะแนนเต็ม 5
        2. ระบุ "จุดแข็ง" และ "จุดที่ควรปรับปรุง" (เป็น Array)
        3. ให้ "คำแนะนำจาก AI"
        4. สร้าง "suggestedAnswer" (คำตอบที่ดีกว่า) โดยมีเงื่อนไขดังนี้: - หากคำตอบของผู้สมัคร (userAnswer) คือ "ไม่รู้", "ไม่ทราบ", "ขอผ่าน" หรือมีคำสั้นเกินไป (< 5 คำ) ให้สร้าง คำตอบตัวอย่างที่เป็นมืออาชีพและสามารถนำไปตอบในการสัมภาษณ์ได้จริง โดย ห้าม อธิบายหลักการ ทฤษฎี หรือเหตุผล ให้เน้นเฉพาะเนื้อหาคำตอบที่กระชับเท่านั้น - หากคำตอบของผู้สมัครเป็นคำตอบปกติ: ให้สร้างคำตอบที่ดีที่สุดที่สมบูรณ์และเป็นมาตรฐาน
        
        ผลลัพธ์ทั้งหมดของคุณต้องเป็นไปตาม JSON Schema ที่กำหนดไว้อย่างเคร่งครัด
        `;

    // 2. ใช้ Schema ส่วนของ item
    const singleAnalysisSchema = {
        type: 'object',
        properties: {
            questionAnalysis: {
                type: 'array',
                items: finalSummarySchema.properties.questionAnalysis.items,
                maxItems: 1, // ต้องมีแค่ 1 คำถามเท่านั้น
            }
        },
        required: ['questionAnalysis']
    };

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [{ role: 'user', parts: [{ text: "โปรดวิเคราะห์คำตอบคำถามนี้" }] }],
            config: {
                systemInstruction: systemPrompt,
                temperature: 0.3,
                responseMimeType: "application/json",
                responseSchema: singleAnalysisSchema,
            },
        });

        const jsonText = response.text.trim();
        const parsedResult = JSON.parse(jsonText);
        
        // 💡 คืนค่า analysis result object (element 0) 
        return parsedResult.questionAnalysis[0]; 

    } catch (error) {
        console.error("Gemini Service Error (generateSingleAnalysis):", error.message);
        // 🎯 [FIX] หากล้มเหลว ให้คืนค่า Object ที่ว่างเปล่า (Empty Structure) 
        // เพื่อป้องกัน Controller ล้มเหลวและเพื่อให้ Frontend แสดงผลเป็นช่องว่าง
        return {
            subScores: [],
            strengths: [],
            improvements: [],
            aiRecommendation: "ไม่สามารถเชื่อมต่อ/วิเคราะห์ข้อมูลจาก AI ได้ กรุณาลองใหม่อีกครั้ง",
            suggestedAnswer: "ไม่มีคำตอบแนะนำเนื่องจากข้อผิดพลาดในการวิเคราะห์",
            suggestedImprovements: "",
        };
    }
};

// -------------------------------------------------------------
// 5. Exports
// -------------------------------------------------------------
exports.generateSingleAnalysis = exports.generateSingleAnalysis; // Export ฟังก์ชันใหม่
exports.generateFinalSummary = exports.generateFinalSummary;
exports.generateFeedbackAndNextQuestion = exports.generateFeedbackAndNextQuestion;
exports.generateFirstQuestion = exports.generateFirstQuestion;