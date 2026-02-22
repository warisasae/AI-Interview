'use strict';
require('dotenv').config();
const bcrypt = require('bcryptjs'); 
const db = require('../models');
const { Category, JobPosition, Question, Answer, User, InterviewSession } = db; 
const { Op } = db.Sequelize;

// --- ข้อมูลสายงาน (Categories) ---
const categories = {
    'Technology & IT': 'Technology & IT',
    'Finance & Data': 'Finance & Data',
    'Marketing & Sales': 'Marketing & Sales',
    'Human Resources': 'Human Resources',
};

// --- ข้อมูลตำแหน่งงานและคำถาม ---
const seedData = [
    // --- ตำแหน่งที่ 1: Frontend Developer (ครบ 5 Type) ---
    { 
        title: 'Frontend Developer',
        category: categories['Technology & IT'], 
        description: 'รับผิดชอบการพัฒนาและดูแลฟีเจอร์ฝั่ง User Interface โดยใช้ React และเทคโนโลยี Frontend สมัยใหม่',
        // ⭐️ 1. แก้ไข skills ให้เป็น JSON
        skills: [
            { "name": "React", "level": 5 },
            { "name": "TypeScript", "level": 4 },
            { "name": "State Mgmt", "level": 4 },
            { "name": "HTML5/CSS3", "level": 3 },
            { "name": "REST APIs", "level": 3 }
        ],
        // ⭐️ 2. เพิ่ม recommendedSkills
        recommendedSkills: ["React Hooks", "Next.js", "Tailwind CSS", "Jest/RTL"],
        // ⭐️ 3. เพิ่ม careerPath
        careerPath: ["Junior Frontend", "Frontend Developer", "Senior Frontend Developer", "Lead Frontend"],
        // ⭐️ 4. เพิ่ม salaryRange
        salaryRange: "45,000 - 80,000 THB",
        questions: [
            // ... (คำถามเหมือนเดิม) ...
            { 
                content: 'อธิบายวงจรชีวิต (Lifecycle) ของ React Component พร้อมยกตัวอย่าง Hooks ที่เกี่ยวข้องมา 3 ตัวอย่าง', 
                type: 'technical',
                exampleAnswerShort: "วงจรชีวิตคือขั้นตอน Mounting, Updating, Unmounting ของ Component Hooks ที่ใช้เช่น useEffect, useState, และ useLayoutEffect เพื่อจัดการ side effects และ state",
                exampleAnswerLong: "วงจรชีวิตมี 3 ระยะ: Mounting (สร้าง Component), Updating (Render ใหม่เมื่อ State/Props เปลี่ยน), Unmounting (ลบ Component). Hooks ที่เกี่ยวข้อง: 1. useState จัดการ State 2. useEffect จัดการ Side Effects 3. useMemo/useCallback เพื่อ Performance Optimization",
                relatedTopicsJson: [{ title: 'useEffect Dependency Array', content: 'การทำงานของ Dependency Array ในการควบคุมการ Render' }]
            },
            { 
                content: 'เล่าถึงโครงการที่คุณพบข้อผิดพลาดด้าน UI/UX ครั้งใหญ่ คุณแก้ไขสถานการณ์นั้นอย่างไร และเรียนรู้อะไรจากมัน?', 
                type: 'behavioral',
                exampleAnswerShort: "ผมใช้หลักการ STAR: S-ลูกค้าพบว่าขั้นตอน Checkout ซับซ้อน T-ต้องลดขั้นตอน T-ใช้ A/B Test R-ลดอัตราการละทิ้งตะกร้าได้ 15%",
                exampleAnswerLong: "พบว่าฟอร์มยาวเกินไป จึงลดฟิลด์ลง 50% และใช้ A/B Test ผลลัพธ์: Conversion Rate เพิ่มขึ้น 20% สิ่งที่เรียนรู้คือ การใช้ Data จาก User Feedback สำคัญกว่าความเห็นส่วนตัว",
                relatedTopicsJson: [{ title: 'STAR Method', content: 'การเล่าเรื่องเชิงพฤติกรรม: Situation, Task, Action, Result' }]
            },
            {
                content: 'หาก Designer ส่งมอบงานออกแบบที่ซับซ้อนและคาดว่าจะใช้เวลาพัฒนานานเกินกำหนด คุณจะสื่อสารกับทีมและ Product Manager อย่างไร?',
                type: 'situational',
                exampleAnswerShort: "ผมจะแจ้ง PM ถึงผลกระทบด้านเวลา และเสนอทางเลือกที่เป็นไปได้ เช่น การแบ่งเฟสการพัฒนา หรือการปรับลดความซับซ้อนของ Animation บางส่วนในเวอร์ชันแรก",
                exampleAnswerLong: "ขั้นตอนคือ: 1. ประเมินเวลา: ทำ Technical Breakdown เพื่อประเมินเวลาที่แท้จริง 2. สื่อสาร: จัดประชุมกับ Designer และ PM เพื่ออธิบายข้อจำกัดทางเทคนิคและผลกระทบ 3. เสนอทางออก: เสนอ MVP (Minimum Viable Product) หรือการใช้ Library สำเร็จรูปเพื่อลดเวลา",
                relatedTopicsJson: [{ title: 'Agile Development', content: 'การทำงานแบบแบ่งเฟสและการปรับเปลี่ยนตามสถานการณ์' }]
            },
            {
                content: 'คุณมองเห็นเทรนด์เทคโนโลยี Frontend ในอีก 2 ปีข้างหน้าอย่างไร และคุณจะรักษาทักษะให้ทันสมัยได้อย่างไร?',
                type: 'cultural',
                exampleAnswerShort: "ผมเชื่อว่า WebAssembly และ Server Components จะมีความสำคัญมากขึ้น ผมจะติดตามผ่าน GitHub, Blogs, และเข้าร่วม Meetup",
                exampleAnswerLong: "เทรนด์: การย้าย Logic ไปยัง Edge Computing (Serverless Functions) และการใช้ AI ในกระบวนการ Development (Co-pilot). วิธีรักษาทักษะ: Dedicate เวลา 4 ชั่วโมงต่อสัปดาห์ในการทำ Side Project หรือ POC (Proof of Concept) ใหม่ๆ",
                relatedTopicsJson: [{ title: 'Future of Frontend', content: 'เทรนด์เทคโนโลยีที่กำลังจะมาถึง' }]
            },
            {
                content: 'จากประสบการณ์ 3 ปีใน React คุณมีโปรเจกต์ไหนที่ภูมิใจที่สุด และบทบาทของคุณในโปรเจกต์นั้นคืออะไร?',
                type: 'resume',
                exampleAnswerShort: "โปรเจกต์ E-commerce ที่ทำมาตั้งแต่ต้นจนจบ ผมรับผิดชอบตั้งแต่การวางโครงสร้าง Component ไปจนถึงการทำ State Management ด้วย Redux/Zustand",
                exampleAnswerLong: "ผมเป็น Lead Frontend ในโปรเจกต์ E-commerce โดยใช้ React + TypeScript และ Tailwind CSS. ความท้าทายคือการ Optimize Performance ให้ LCP < 2.5s ซึ่งผมทำสำเร็จโดยใช้ Code Splitting และ Dynamic Imports",
                relatedTopicsJson: [{ title: 'Project Ownership', content: 'ความรับผิดชอบในโปรเจกต์ที่ผ่านมา' }]
            },
        ]
    },
    // --- ตำแหน่งที่ 2: Backend Engineer (ครบ 5 Type) ---
    { 
        title: 'Backend Engineer',
        category: categories['Technology & IT'],
        description: 'ออกแบบ สร้าง และดูแลแอปพลิเคชันฝั่ง Server-side และ APIs ให้มีประสิทธิภาพและขยายตัวได้',
        // ⭐️ 1. แก้ไข skills ให้เป็น JSON
        skills: [
            { "name": "Node.js", "level": 5 },
            { "name": "Database/SQL", "level": 5 },
            { "name": "Microservices", "level": 4 },
            { "name": "Docker", "level": 3 },
            { "name": "Cloud (AWS)", "level": 3 }
        ],
        // ⭐️ 2. เพิ่ม recommendedSkills
        recommendedSkills: ["NestJS", "PostgreSQL", "RabbitMQ", "Kubernetes"],
        // ⭐️ 3. เพิ่ม careerPath
        careerPath: ["Junior Backend", "Backend Engineer", "Senior Backend Engineer", "Staff Engineer"],
        // ⭐️ 4. เพิ่ม salaryRange
        salaryRange: "50,000 - 95,000 THB",
        questions: [
            // ... (คำถามเหมือนเดิม) ...
            { 
                content: 'อธิบายความแตกต่างระหว่าง Authentication (AuthN) และ Authorization (AuthZ) พร้อมยกตัวอย่างการนำไปใช้ใน API', 
                type: 'technical',
                exampleAnswerShort: "AuthN คือการพิสูจน์ตัวตน ('คุณคือใคร?') เช่น Username/Password ส่วน AuthZ คือการอนุญาตสิทธิ์ ('คุณทำอะไรได้บ้าง?') เช่น Role-Based Access Control (RBAC)",
                exampleAnswerLong: "AuthN ยืนยันตัวตน (มักใช้ JWT/Session) AuthZ ตัดสินใจว่าผู้ใช้มีสิทธิ์เข้าถึงทรัพยากรหรือไม่ ตัวอย่างการใช้: ผู้ใช้ Login (AuthN) ได้รับ Token จากนั้น API ใช้ Token เพื่อตรวจสอบสิทธิ์ (AuthZ) ก่อนประมวลผล",
                relatedTopicsJson: [{ title: 'JWT vs Session', content: 'ข้อดีข้อเสียของแต่ละวิธีการจัดการ Token' }]
            },
            { 
                content: 'เล่าถึงครั้งที่คุณต้อง Debug ปัญหา Production ที่ซับซ้อนและใช้เวลานาน คุณใช้เครื่องมืออะไร และเรียนรู้อะไรจากการแก้ไขครั้งนั้น?', 
                type: 'behavioral',
                exampleAnswerShort: "ใช้เครื่องมือ Monitoring (เช่น Prometheus/Grafana) และ Distributed Tracing (เช่น Jaeger) พบว่าปัญหาเกิดจาก Deadlock ใน Database สิ่งที่เรียนรู้คือ ต้องมี Observability ที่ดี",
                exampleAnswerLong: "สถานการณ์: Latency สูงขึ้นเป็นเวลา 2 ชั่วโมง การกระทำ: ใช้ Tracing เพื่อหา Bottle Neck พบว่า Query หนึ่งถูก Lock ไว้ ผลลัพธ์: แก้ไข Indexing และ Refactor Query สรุป: การทำ Log และ Trace ที่ละเอียดช่วยระบุปัญหาได้เร็วขึ้น 90%",
                relatedTopicsJson: [{ title: 'Distributed Tracing', content: 'การติดตาม Request ข้าม Services' }]
            },
            {
                content: 'หากมี API ตัวหนึ่งที่คุณดูแลอยู่เริ่มทำงานช้าลงอย่างเห็นได้ชัด คุณจะมีขั้นตอนการตรวจสอบและแก้ไขปัญหานี้อย่างไร?',
                type: 'situational',
                exampleAnswerShort: "ขั้นตอนแรกคือตรวจสอบ Logs และ Metrics เพื่อหาว่าส่วนไหนที่ช้า (DB query, external API call, หรือ business logic) จากนั้นใช้ Profiling tool เพื่อเจาะลึกปัญหา",
                exampleAnswerLong: "1. **Identify:** ใช้ APM (Application Performance Monitoring) เพื่อดูว่า Transaction ไหนที่ช้า 2. **Isolate:** ตรวจสอบว่าปัญหาเกิดจาก CPU, Memory, I/O หรือไม่ 3. **Hypothesize:** ตั้งสมมติฐาน เช่น DB query ไม่มี index หรือมีการเรียก API ภายนอกที่ช้า 4. **Test & Fix:** ทำการแก้ไข เช่น เพิ่ม Index, เพิ่ม Cache หรือ Refactor โค้ด",
                relatedTopicsJson: [{ title: 'Application Performance Monitoring (APM)', content: 'เครื่องมือสำหรับตรวจสอบประสิทธิภาพแอปพลิเคชัน' }]
            },
            {
                content: 'คุณมีความเห็นอย่างไรเกี่ยวกับการเขียน Unit Tests และ Integration Tests ในงาน Backend? ทีมของคุณมีการใช้ TDD หรือไม่?',
                type: 'cultural',
                exampleAnswerShort: "ผมเชื่อว่า Unit Test สำคัญที่สุดในการยืนยัน Business Logic ส่วน Integration Test ใช้สำหรับ Flow หลักๆ ทีมของผมเน้นการทำ Code Review และมี Test Coverage ขั้นต่ำ 80%",
                exampleAnswerLong: "การทำ Test ช่วยลด Regression Bug และเพิ่มความมั่นใจในการ Deploy ทีมของเราใช้ Principle ในการเขียน Testable Code และใช้ Jest/Mocha ในการทำ Unit Test และใช้ Supertest ในการทำ Integration Test เพื่อความเสถียรของ API",
                relatedTopicsJson: [{ title: 'Test Driven Development (TDD)', content: 'แนวคิดการพัฒนาซอฟต์แวร์ที่เน้นการทดสอบ' }]
            },
            {
                content: 'เล่าถึงความท้าทายทางสถาปัตยกรรมที่คุณเคยเจอในการทำงานกับ Database หรือ Microservices ที่ผ่านมา',
                type: 'resume',
                exampleAnswerShort: "ความท้าทายคือการจัดการ Distributed Transactions ในระบบ Microservices ผมใช้ Saga Pattern ร่วมกับ RabbitMQ เพื่อให้เกิด Eventual Consistency",
                exampleAnswerLong: "ผมเคยเจอปัญหาเรื่อง Data Consistency ใน Microservices. วิธีแก้คือการใช้ Debezium เพื่อทำ Change Data Capture (CDC) และส่ง Event ไปยัง Services อื่นๆ แทนการเรียก API ตรงๆ ซึ่งทำให้ระบบมีความยืดหยุ่นและเสถียรในการจัดการ Transaction มากขึ้น",
                relatedTopicsJson: [{ title: 'Distributed Transactions', content: 'การจัดการ Transaction ในระบบ Microservices' }]
            },
        ]
    },
    // --- ตำแหน่งที่ 3: Marketing Manager (ครบ 5 Type) ---
    {
        title: 'Marketing Manager',
        category: categories['Marketing & Sales'],
        description: 'พัฒนาและดำเนินกลยุทธ์การตลาดเพื่อสร้างการรับรู้ต่อแบรนด์ (Brand Awareness) และสร้าง Lead',
        // ⭐️ 1. แก้ไข skills ให้เป็น JSON
        skills: [
            { "name": "SEO/SEM", "level": 5 },
            { "name": "Data Analysis", "level": 4 },
            { "name": "Content Strategy", "level": 4 },
            { "name": "Social Media", "level": 3 },
            { "name": "CRM", "level": 3 }
        ],
        // ⭐️ 2. เพิ่ม recommendedSkills
        recommendedSkills: ["Google Ads", "HubSpot", "Tableau", "Brand Strategy"],
        // ⭐️ 3. เพิ่ม careerPath
        careerPath: ["Marketing Specialist", "Marketing Manager", "Senior Marketing Manager", "Head of Marketing"],
        // ⭐️ 4. เพิ่ม salaryRange
        salaryRange: "60,000 - 110,000 THB",
        questions: [
            // ... (คำถามเหมือนเดิม) ...
            { 
                content: 'คุณมีวิธีการวัดผลความสำเร็จของแคมเปญการตลาดอย่างไร? และ KPI หลักที่คุณมุ่งเน้นคืออะไร?', 
                type: 'technical',
                exampleAnswerShort: "ใช้ KPIs ที่สอดคล้องกับ Funnel Stage เช่น Top-of-Funnel (Reach, CTR), Middle (CPL, MQL), Bottom (CPA, ROAS, LTV)",
                exampleAnswerLong: "ใช้ **ROAS (Return on Ad Spend)** เป็น Metric หลักในการตัดสินใจลงทุน และใช้ **CPA (Cost Per Acquisition)** เพื่อควบคุมงบประมาณ การวัดผลต้องเชื่อมโยง Revenue และ Business Goal โดยตรง",
                relatedTopicsJson: [{ title: 'Marketing Funnel Stages', content: 'ความสัมพันธ์ของ KPI กับ Customer Journey' }]
            },
            { 
                content: 'เล่าถึงแคมเปญที่คุณจัดการแล้วไม่เป็นไปตามแผน คุณแก้ไขสถานการณ์นั้นอย่างไร และเรียนรู้อะไรจากมัน?', 
                type: 'behavioral',
                exampleAnswerShort: "สถานการณ์: แคมเปญ Paid Social มี CTR สูงแต่ Conversion ต่ำมาก การแก้ไข: วิเคราะห์ Audience Segmentation และพบว่า Target Audience กว้างเกินไป จึงปรับ Creative/Message ให้ Niche ขึ้น",
                exampleAnswerLong: "การกระทำ: หยุดแคมเปญทันทีที่เห็นสัญญาณไม่ดี วิเคราะห์ Data ใน Google Analytics/CRM เพื่อหาจุดรั่วไหล พบว่า Message ไม่สอดคล้องกับ Landing Page ผลลัพธ์: ปรับปรุง Message และกลับมา Launch ใหม่ ทำให้ได้ CPA ต่ำลง 30%",
                relatedTopicsJson: [{ title: 'Root Cause Analysis', content: 'การหาสาเหตุหลักของความล้มเหลว' }]
            },
            {
                content: 'หากงบประมาณการตลาดถูกตัดลง 20% อย่างกระทันหัน คุณจะปรับเปลี่ยนกลยุทธ์อย่างไรเพื่อยังคงรักษา Performance ให้ได้ใกล้เคียงเดิมที่สุด?',
                type: 'situational',
                exampleAnswerShort: "จะเน้นไปที่ช่องทาง Organic (SEO, Content Marketing) และช่องทาง Paid ที่มี ROAS สูงที่สุด โดยอาจจะลดงบในส่วนของ Awareness campaign ลงชั่วคราว",
                exampleAnswerLong: "1. **Analyze:** วิเคราะห์ Performance ของทุกช่องทางเพื่อหาว่าช่องทางไหนมีประสิทธิภาพสูงสุด (ROAS/CPA) 2. **Prioritize:** จัดลำดับความสำคัญโดยเน้นที่ Bottom-of-Funnel (Conversion) และลดงบช่องทางที่ใช้สร้าง Brand Awareness 3. **Optimize:** เพิ่มประสิทธิภาพของแคมเปญที่ยังคงรันอยู่ เช่น ปรับปรุง Targeting หรือ Creative",
                relatedTopicsJson: [{ title: 'Return on Ad Spend (ROAS)', content: 'การวัดผลตอบแทนจากการลงทุนในโฆษณา' }]
            },
            {
                content: 'คุณคิดว่าอะไรคือความท้าทายที่ใหญ่ที่สุดของการเป็น Marketing Manager ในยุคที่ AI เข้ามามีบทบาท และคุณจะใช้ AI ให้เป็นประโยชน์ได้อย่างไร?',
                type: 'cultural',
                exampleAnswerShort: "ความท้าทายคือการรักษา Human Touch และ Brand Voice ผมจะใช้ AI ในงานที่ต้องทำซ้ำๆ เช่น A/B Testing, Segmenting และการเขียน Ad Copy ที่เป็นร่างแรก",
                exampleAnswerLong: "ความท้าทายคือการหลีกเลี่ยงการพึ่งพา AI จนขาดความคิดสร้างสรรค์. ผมใช้ AI เพื่อวิเคราะห์ Attribution Model ที่ซับซ้อน และใช้ Generative AI ในการปรับเปลี่ยน Creative ให้เข้ากับแต่ละ Segment แบบ Real-time ทำให้ทีมมีเวลาไปมุ่งเน้นกลยุทธ์ที่ใหญ่ขึ้น",
                relatedTopicsJson: [{ title: 'AI in Marketing', content: 'การประยุกต์ใช้ปัญญาประดิษฐ์ในงานการตลาด' }]
            },
            {
                content: 'เล่าถึงความสำเร็จทางการตลาดที่ใหญ่ที่สุดของคุณในช่วง 1 ปีที่ผ่านมา ซึ่งส่งผลกระทบต่อ Revenue ของบริษัทโดยตรง',
                type: 'resume',
                exampleAnswerShort: "ผมนำทีมทำ Customer Retention Campaign โดยใช้ Email Automation ซึ่งส่งผลให้ LTV (Lifetime Value) ของลูกค้าเพิ่มขึ้น 18%",
                exampleAnswerLong: "ผมสร้าง Personalization Engine โดยใช้ข้อมูล CRM ในการส่ง Dynamic Content ผ่าน Email และ Paid Media ทำให้ Conversion Rate เพิ่มขึ้น 15% และได้นำเสนอผลงานนี้ต่อ C-Level เพื่อขอ Budget เพิ่มสำหรับปีถัดไป",
                relatedTopicsJson: [{ title: 'Customer Lifetime Value (LTV)', content: 'การวัดมูลค่าของลูกค้าตลอดช่วงชีวิต' }]
            }
        ]
    },

    // --- ตำแหน่งที่ 4: HR Specialist (ครบ 5 Type) ---
    {
        title: 'HR Specialist',
        category: categories['Human Resources'],
        description: 'จัดการงาน HR ประจำวัน ตั้งแต่การสรรหา, Onboarding, ไปจนถึงการดูแลความสัมพันธ์ของพนักงาน',
        // ⭐️ 1. แก้ไข skills ให้เป็น JSON
        skills: [
            { "name": "Recruitment", "level": 5 },
            { "name": "Emp. Relations", "level": 5 },
            { "name": "Labor Law", "level": 4 },
            { "name": "HRIS/Data", "level": 3 },
            { "name": "C&B", "level": 3 }
        ],
        // ⭐️ 2. เพิ่ม recommendedSkills
        recommendedSkills: ["Talent Acquisition", "People Analytics", "Workday", "Performance Management"],
        // ⭐️ 3. เพิ่ม careerPath
        careerPath: ["HR Coordinator", "HR Specialist", "HR Business Partner", "HR Manager"],
        // ⭐️ 4. เพิ่ม salaryRange
        salaryRange: "40,000 - 70,000 THB",
        questions: [
            // ... (คำถามเหมือนเดิม) ...
            { 
                content: 'คุณจะสร้างนโยบายการลาเพื่อเลี้ยงดูบุตร (Parental Leave Policy) ที่ดีและเป็นธรรมสำหรับพนักงานได้อย่างไร?', 
                type: 'technical',
                exampleAnswerShort: "ต้องครอบคลุมทั้งผู้ให้กำเนิดและผู้รับบุตรบุญธรรม (Gender Neutral) กำหนดระยะเวลาจ่ายเงินเดือนและสิทธิประโยชน์ให้ชัดเจน และมีการสื่อสารที่โปร่งใส",
                exampleAnswerLong: "ควรรวมถึงการลาแบบได้รับค่าจ้าง (Paid Leave) ที่สามารถแบ่งใช้ได้ระหว่างพ่อแม่, มี Flexible Return-to-Work Program, และมีการสนับสนุนการเลี้ยงดูบุตรในช่วงกลับมาทำงาน (เช่น ห้องปั๊มนม) ต้องตรวจสอบให้เป็นไปตามกฎหมายแรงงานท้องถิ่น",
                relatedTopicsJson: [{ title: 'Work-Life Balance Benefits', content: 'สิทธิประโยชน์เพื่อสร้างสมดุลชีวิตและการทำงาน' }]
            },
            { 
                content: 'เล่าถึงสถานการณ์ที่คุณต้องไกล่เกลี่ยข้อพิพาทระหว่างพนักงาน 2 คนที่มีความเห็นขัดแย้งกันอย่างรุนแรง คุณจัดการอย่างไร?', 
                type: 'behavioral',
                exampleAnswerShort: "ใช้หลักการ Mediate, แยกคุยทีละคนเพื่อทำความเข้าใจมุมมอง, นำกลับมาคุยร่วมกันเพื่อหา Common Ground และสรุปเป็น Action Plan ที่ทั้งสองฝ่ายยอมรับได้",
                exampleAnswerLong: "1. **ฟังอย่างเป็นกลาง:** จัดการประชุมแยก (Private Meetings) เพื่อให้ทั้งสองฝ่ายรู้สึกปลอดภัย 2. **ระบุประเด็น:** แยกข้อเท็จจริงออกจากอารมณ์ 3. **หาทางออก:** เน้นที่ผลลัพธ์ทางธุรกิจและการทำงานร่วมกันในอนาคต โดยมี HR เป็นผู้ติดตามผลลัพธ์ เพื่อยุติข้อพิพาทอย่างเป็นทางการ",
                relatedTopicsJson: [{ title: 'Conflict Resolution Techniques', content: 'วิธีรับมือเมื่อเกิดความขัดแย้งในที่ทำงาน' }]
            },
            {
                content: 'หากคุณพบว่าหัวหน้างานคนหนึ่งมีพฤติกรรมที่อาจเข้าข่ายการเลือกปฏิบัติ (Discrimination) คุณจะมีขั้นตอนการตรวจสอบและดำเนินการอย่างไร?',
                type: 'situational',
                exampleAnswerShort: "จะเริ่มจากการรวบรวมข้อมูลอย่างเป็นความลับ, สัมภาษณ์ผู้ที่เกี่ยวข้องอย่างรอบคอบ, และนำเสนอข้อเท็จจริงให้ผู้บริหารระดับสูงเพื่อตัดสินใจตามนโยบายบริษัทและกฎหมาย",
                exampleAnswerLong: "1. **Documentation:** บันทึกข้อร้องเรียนและรวบรวมหลักฐานที่เป็นกลาง 2. **Investigation:** สัมภาษณ์พยานและผู้ถูกกล่าวหาโดยไม่ชี้นำ 3. **Conclusion:** สรุปผลการสอบสวนและเสนอแนวทางการแก้ไข เช่น การตักเตือน, การอบรม, หรือการดำเนินการทางวินัย",
                relatedTopicsJson: [{ title: 'Workplace Investigation', content: 'กระบวนการสอบสวนข้อเท็จจริงในที่ทำงาน' }]
            },
            {
                content: 'คุณเข้าใจวัฒนธรรมองค์กรของเรา (Growth Mindset/Customer-Centric) อย่างไร และคุณจะส่งเสริมวัฒนธรรมนี้ในการทำงานประจำวันได้อย่างไร?',
                type: 'cultural',
                exampleAnswerShort: "Growth Mindset คือการเชื่อว่าความสามารถพัฒนาได้ ผมจะส่งเสริมโดยการสนับสนุนให้พนักงานรับ Feedback และจัด Training Program ที่เน้นทักษะใหม่ๆ",
                exampleAnswerLong: "ผมจะเน้นการสร้าง Feedback Loop ที่เป็นบวกและไม่ตัดสิน (Non-judgmental) จัดให้มีการ Mentorship Program ข้ามแผนก และฉลองความสำเร็จที่มาจากการเรียนรู้และความพยายาม มากกว่าแค่ผลลัพธ์ที่สมบูรณ์แบบ",
                relatedTopicsJson: [{ title: 'Organizational Culture', content: 'การสร้างและรักษาวัฒนธรรมองค์กร' }]
            },
            {
                content: 'คุณมีประสบการณ์ในการใช้ HRIS (HR Information System) ใดบ้าง และคุณใช้มันอย่างไรในการตัดสินใจเชิงกลยุทธ์?',
                type: 'resume',
                exampleAnswerShort: "ผมมีประสบการณ์ใช้ Workday และ BambooHR ผมใช้มันในการดึงข้อมูล Attrition Rate, Time-to-Hire และ Diversity Metrics เพื่อวางแผนกลยุทธ์ Talent Acquisition",
                exampleAnswerLong: "ผมใช้ Power BI เชื่อมต่อกับ HRIS เพื่อสร้าง Dashboard ที่แสดงผล People Analytics ผมใช้ข้อมูลนี้ในการระบุว่าพนักงานกลุ่มใดที่มีความเสี่ยงในการลาออกสูง และทำการ Intervention (แทรกแซง) เพื่อรักษาพนักงานกลุ่มนั้นได้ทันท่วงที",
              relatedTopicsJson: [{ title: 'HR Analytics', content: 'การใช้ข้อมูลในการตัดสินใจด้านทรัพยากรบุคคล' }]
            }
        ]
    },

    // --- [START] 🚀 เพิ่มข้อมูล Finance & Data ที่ขาดไป ---
    // --- ตำแหน่งที่ 5: Data Analyst (ครบ 5 Type) ---
    {
      title: 'Data Analyst',
      category: categories['Finance & Data'],
      description: 'วิเคราะห์ข้อมูลขนาดใหญ่เพื่อค้นหา Insights ทางธุรกิจ และนำเสนอผลลัพธ์ผ่าน Dashboard',
      skills: [
          { "name": "SQL", "level": 5 },
          { "name": "Python/R", "level": 4 },
          { "name": "Data Viz (Tableau/PowerBI)", "level": 4 },
          { "name": "Statistics", "level": 3 },
          { "name": "ETL", "level": 3 }
      ],
      recommendedSkills: ["Data Warehousing", "Machine Learning", "Google Analytics", "BigQuery"],
      careerPath: ["Junior Data Analyst", "Data Analyst", "Senior Data Analyst", "Data Science Manager"],
      salaryRange: "40,000 - 75,000 THB",
      questions: [
        { 
            content: 'อธิบายความแตกต่างระหว่าง SQL และ NoSQL Database พร้อมยกตัวอย่างการใช้งานที่เหมาะสมของแต่ละประเภท', 
            type: 'technical',
            exampleAnswerShort: "SQL เป็นตาราง (Relational) เหมาะกับข้อมูลที่มีโครงสร้างชัดเจนเช่นระบบธนาคาร NoSQL เป็นเอกสาร (Non-relational) เหมาะกับข้อมูลยืดหยุ่นเช่น Social Media",
            exampleAnswerLong: "SQL (เช่น PostgreSQL) ใช้ Schema ที่เข้มงวด, มี ACID compliance, เหมาะกับงาน Transaction. NoSQL (เช่น MongoDB) มี Schema ยืดหยุ่น, Scale-out ได้ง่าย, เหมาะกับข้อมูลที่ไม่มีโครงสร้างชัดเจนหรือต้องการความเร็วในการอ่าน/เขียนสูง",
            relatedTopicsJson: [{ title: 'Database Types', content: 'การเลือกใช้ฐานข้อมูลให้เหมาะกับงาน' }]
        },
        { 
            content: 'เล่าถึงครั้งที่คุณต้องนำเสนอข้อมูลที่ซับซ้อนให้กับผู้บริหารหรือทีมที่ไม่ใช่สายเทคนิค คุณทำอย่างไรให้พวกเขาเข้าใจ?', 
            type: 'behavioral',
            exampleAnswerShort: "ใช้หลักการ STAR: ผมต้องนำเสนอผลวิเคราะห์ Customer Churn Rate ให้ทีม Marketing ผมจึงตัดศัพท์เทคนิคออก, ใช้กราฟที่ชัดเจน (Data Viz), และเน้น Actionable Insight ที่ทีมนำไปใช้ต่อได้",
            exampleAnswerLong: "S: ต้องเสนอผลวิเคราะห์ Customer Segmentation T: เป้าหมายคือให้ทีม Marketing เข้าใจและนำไปสร้างแคมเปญ A: ผมหลีกเลี่ยงการโชว์ Query หรือ Model แต่ใช้ Persona และ Bar Chart เปรียบเทียบ LTV ของแต่ละกลุ่ม R: ทีม Marketing เข้าใจและนำไปปรับแคมเปญได้ตรงจุด",
            relatedTopicsJson: [{ title: 'Data Storytelling', content: 'การเล่าเรื่องด้วยข้อมูล' }]
        },
        {
            content: 'หากคุณได้รับชุดข้อมูล (Dataset) จากลูกค้าที่ดูเหมือนจะไม่สมบูรณ์หรือมีข้อผิดพลาด (Dirty Data) คุณจะมีขั้นตอนการจัดการอย่างไรก่อนเริ่มวิเคราะห์?',
            type: 'situational',
            exampleAnswerShort: "ผมจะเริ่มด้วยการทำ Data Cleansing: ตรวจสอบ Missing Values, Outliers, และความถูกต้องของ Data Type จากนั้นจะสื่อสารกลับไปหา Data Owner เพื่อยืนยันความถูกต้องก่อนวิเคราะห์",
            exampleAnswerLong: "1. **Assess:** ทำ Data Profiling เพื่อดูภาพรวม (เช่น % missing data, min/max values) 2. **Clean:** ใช้วิธี Imputation (เช่น เติม Mean/Median) หรือ Remove แถวที่ข้อมูลไม่ครบ 3. **Validate:** สุ่มตรวจสอบข้อมูลกับ Business Logic (เช่น อายุคนไม่ควรเกิน 120) 4. **Communicate:** แจ้งกลับไปหาผู้เกี่ยวข้องหากพบความผิดปกติร้ายแรง",
            relatedTopicsJson: [{ title: 'Data Cleansing', content: 'กระบวนการเตรียมข้อมูลก่อนการวิเคราะห์' }]
        },
        {
            content: 'คุณติดตามเทรนด์ เครื่องมือ หรือเทคนิคใหม่ๆ ในสายงาน Data อย่างไรบ้าง?',
            type: 'cultural',
            exampleAnswerShort: "ผมติดตาม Medium Blogs ด้าน Data Science, อ่าน Whitepaper ของเครื่องมือใหม่ๆ เช่น dbt หรือ Airflow และชอบเข้าร่วม Community ใน Kaggle ครับ",
            exampleAnswerLong: "ผมแบ่งเวลาเรียนรู้ 10% ของเวลาทำงาน: 1. ติดตาม Medium (เช่น Towards Data Science) 2. มีส่วนร่วมใน Stack Overflow/Kaggle 3. ลองทำโปรเจกต์ส่วนตัวโดยใช้เทคโนโลยีใหม่ๆ เพื่อให้เข้าใจการใช้งานจริง",
            relatedTopicsJson: [{ title: 'Continuous Learning', content: 'การเรียนรู้ตลอดชีวิตในสายงานเทคโนโลยี' }]
        },
        {
            content: 'จากโปรเจกต์ที่ผ่านมา โปรเจกต์ Dashboard หรือการวิเคราะห์ใดที่คุณภูมิใจที่สุด และผลกระทบที่เกิดขึ้นคืออะไร?',
            type: 'resume',
            exampleAnswerShort: "ผมทำ Dashboard วิเคราะห์ Sales Performance ด้วย Tableau ซึ่งช่วยให้ทีม Sales เห็นคอขวดใน Pipeline และสามารถเพิ่ม Conversion Rate ได้ 10%",
            exampleAnswerLong: "ผมภูมิใจในโปรเจกต์วิเคราะห์ Customer Churn ครับ ผมใช้ Logistic Regression Model เพื่อหาปัจจัยที่ทำให้ลูกค้ายกเลิกบริการ และสร้าง Dashboard รายงานผล ทำให้ทีม CS สามารถติดต่อลูกค้ากลุ่มเสี่ยงได้ทันก่อนที่พวกเขาจะยกเลิกบริการจริง",
            relatedTopicsJson: [{ title: 'Project Impact', content: 'การวัดผลกระทบของงานที่ทำต่อธุรกิจ' }]
        }
      ]
    },
    // --- ตำแหน่งที่ 6: Financial Analyst (ครบ 5 Type) ---
    {
      title: 'Financial Analyst',
      category: categories['Finance & Data'],
      description: 'วิเคราะห์ข้อมูลทางการเงิน งบการเงิน และสร้างแบบจำลองทางการเงิน (Financial Modeling) เพื่อสนับสนุนการตัดสินใจ',
      skills: [
          { "name": "Financial Modeling", "level": 5 },
          { "name": "Advanced Excel", "level": 5 },
          { "name": "Valuation (DCF)", "level": 4 },
          { "name": "Financial Reporting", "level": 4 },
          { "name": "SQL/Python", "level": 2 }
      ],
      recommendedSkills: ["CFA/FRM", "Capital Budgeting", "Due Diligence", "Power BI"],
      careerPath: ["Junior Analyst", "Financial Analyst", "Senior Financial Analyst", "Finance Manager/CFO"],
      salaryRange: "50,000 - 90,000 THB",
      questions: [
        { 
            content: 'อธิบาย 3 วิธีหลักในการประเมินมูลค่าบริษัท (Company Valuation Models) และข้อดีข้อเสียของแต่ละวิธี', 
            type: 'technical',
            exampleAnswerShort: "มี 3 วิธีหลัก: 1. DCF (Discounted Cash Flow) 2. Comparable Company Analysis (Comps) 3. Precedent Transactions",
            exampleAnswerLong: "1. **DCF:** ประเมินจากกระแสเงินสดในอนาคต (ข้อดี: ละเอียด, ข้อเสีย: ขึ้นกับสมมติฐานเยอะ) 2. **Comps:** เทียบกับบริษัทคล้ายๆ กันในตลาด (ข้อดี: ใช้ข้อมูลจริง, ข้อเสีย: อาจหาตัวเทียบยาก) 3. **Precedent Transactions:** เทียบกับการซื้อขายที่เกิดขึ้นจริง (ข้อดี: สะท้อน Market Price, ข้อเสีย: ข้อมูลอาจเก่า)",
            relatedTopicsJson: [{ title: 'Discounted Cash Flow (DCF)', content: 'การประเมินมูลค่าจากกระแสเงินสด' }]
        },
        { 
            content: 'เล่าถึงครั้งที่การวิเคราะห์ของคุณช่วยให้บริษัทตัดสินใจลงทุน (หรือ "ไม่" ลงทุน) ในโปรเจกต์ที่สำคัญได้สำเร็จ', 
            type: 'behavioral',
            exampleAnswerShort: "ผมทำโมเดลประเมิน IRR และ NPV ของโปรเจกต์ใหม่ พบว่าผลตอบแทนต่ำกว่า Hurdle Rate ที่บริษัทตั้งไว้ จึงเสนอให้ชะลอการลงทุนและหาทางลดต้นทุนก่อน",
            exampleAnswerLong: "S: บริษัทพิจารณาเปิดสาขาใหม่ T: ผมได้รับมอบหมายให้ทำ Feasibility Study A: ผมสร้าง Financial Model 5 ปี ประเมินทั้ง NPV, IRR, และ Payback Period พบว่ามีความเสี่ยงสูงจากค่าเช่าที่ดิน R: ผมเสนอให้เจรจาค่าเช่าใหม่ หรือพิจารณาทำเลอื่นแทน ทำให้บริษัทรอดพ้นจากการลงทุนที่อาจขาดทุน",
            relatedTopicsJson: [{ title: 'Capital Budgeting', content: 'การประเมินความคุ้มค่าของโครงการ' }]
        },
        {
            content: 'หากคุณพบข้อผิดพลาดร้ายแรง (เช่น คำนวณผิด) ในรายงานทางการเงินที่ถูกส่งให้ผู้บริหารไปแล้วเมื่อวานนี้ คุณจะจัดการอย่างไร?',
            type: 'situational',
            exampleAnswerShort: "ผมจะรีบแจ้งหัวหน้าทันที, ตรวจสอบผลกระทบ, แก้ไขตัวเลขให้ถูกต้อง, และส่งเวอร์ชันที่แก้ไขใหม่ (v2) พร้อมคำอธิบายจุดที่แก้ไขโดยเร็วที่สุด",
            exampleAnswerLong: "1. **Acknowledge:** ยอมรับข้อผิดพลาดและแจ้งหัวหน้าทันที ไม่ปิดบัง 2. **Assess:** ประเมินผลกระทบว่าร้ายแรงแค่ไหน 3. **Correct:** แก้ไขรายงานโดยเร็วที่สุด 4. **Communicate:** ส่ง Email ฉบับแก้ไขให้ผู้เกี่ยวข้องทุกคน ระบุจุดที่แก้ไขอย่างชัดเจน (เช่น 'โปรดดูตัวเลขในหน้า 5 บรรทัดที่ 3 ใหม่') และขอโทษในความผิดพลาด",
            relatedTopicsJson: [{ title: 'Accountability', content: 'ความรับผิดชอบในหน้าที่' }]
        },
        {
            content: 'คุณจัดการกับแรงกดดันและความเครียดในช่วงปิดงบสิ้นไตรมาส (Quarter-End Close) ที่มี Deadline ชัดเจนอย่างไร?',
            type: 'cultural',
            exampleAnswerShort: "ผมจะวางแผนงานล่วงหน้า, แบ่ง Task ให้ชัดเจน, และสื่อสารกับทีมอื่นๆ (เช่น บัญชี) ตลอดเวลา หากพบปัญหาจะรีบแจ้งทันที ไม่รอจนนาทีสุดท้าย",
            exampleAnswerLong: "ผมใช้การ Prioritization ครับ: 1. วางแผน Checklist ก่อนเริ่มช่วงปิดงบ 2. โฟกัสงานที่สำคัญที่สุดก่อน (Critical Path) 3. สื่อสารกับทีมตลอดเวลา 4. หลังจบช่วงปิดงบ จะทำ Post-Mortem เพื่อหาจุดที่ปรับปรุงได้ในครั้งต่อไป",
            relatedTopicsJson: [{ title: 'Stress Management', content: 'การจัดการความเครียด' }]
        },
        {
            content: 'คุณมีประสบการณ์ในการทำ Due Diligence หรือการวิเคราะห์งบการเงินเพื่อการควบรวมกิจการ (M&A) อย่างไรบ้าง?',
            type: 'resume',
            exampleAnswerShort: "ผมเคยมีส่วนร่วมในการทำ Financial Due Diligence โดยรับผิดชอบการตรวจสอบ Quality of Earnings (QoE) และการวิเคราะห์ Working Capital ของบริษัทเป้าหมายครับ",
            exampleAnswerLong: "ในดีลล่าสุด ผมรับผิดชอบการวิเคราะห์งบการเงินย้อนหลัง 3 ปีของบริษัท Target โดยเน้นการทำ Normalization Adjustments เพื่อหา EBITDA ที่แท้จริง และสร้าง Pro-forma financial statements เพื่อประเมิน Synergy หลังการควบรวมกิจการ",
            relatedTopicsJson: [{ title: 'Mergers & Acquisitions (M&A)', content: 'กระบวนการควบรวมกิจการ' }]
        }
      ]
    },
    // --- [END] 🚀 สิ้นสุดส่วนที่เพิ่ม ---
];


// ⭐️ เปลี่ยนฟังก์ชัน seedDatabase() ให้เป็น up/down ⭐️
module.exports = {
    up: async (queryInterface, Sequelize) => {
        try {
            console.log('Starting database seeding...');
            await db.sequelize.authenticate();
            console.log('Database connection has been established successfully.');

            // 1. --- ล้างข้อมูล (แก้ไขการล้าง User) ---
            console.log('Cleaning up old data...');
            // ⚠️ [FIX] ใช้ queryInterface.bulkDelete() สำหรับ Seeder
            await queryInterface.bulkDelete('InterviewSessions', null, {});
            await queryInterface.bulkDelete('Answers', null, {});
            await queryInterface.bulkDelete('Questions', null, {});
            await queryInterface.bulkDelete('JobPositions', null, {});
            await queryInterface.bulkDelete('Categories', null, {});
            
            // ลบ User ที่ *ไม่ใช่* @ku.th (เพื่อเก็บ account พัฒนาของคุณไว้)
            await User.destroy({ 
                where: { 
                    email: { [Op.notLike]: '%@ku.th' },
                }, 
                cascade: true 
            });
            
            console.log('Cleaned up old data successfully.');

            
            // 2. --- สร้าง Admin User ---
            console.log('Ensuring admin user exists...');
            const ADMIN_EMAIL = 'admin@interviewly.com';
            const ADMIN_PASSWORD = 'admin123'; 
            
            const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

            const [adminUser] = await User.findOrCreate({
                where: { email: ADMIN_EMAIL },
                defaults: {
                    firstName: 'Admin',
                    lastName: 'Interviewly',
                    email: ADMIN_EMAIL,
                    password: hashedPassword,
                    role: 'admin', 
                    profilePictureUrl: null
                }
            });
            // อัปเดตเสมอเพื่อตั้งค่ารหัสผ่านล่าสุด
            await adminUser.update({ password: hashedPassword, role: 'admin' });
            console.log(`- Ensured Admin user: ${ADMIN_EMAIL}. (Password/Role updated)`);


            // 3. --- สร้าง Categories, JobPositions, และ Questions ---
            const categoryMap = {};
            const positionMap = {}; 
            let frontendPosition; 
            
            for (const name of Object.values(categories)) {
                const [category] = await Category.findOrCreate({
                    where: { name: name },
                });
                categoryMap[name] = category.id;
            }
            console.log(`- Ensured ${Object.keys(categories).length} Categories.`);

            for (const data of seedData) {
                const categoryId = categoryMap[data.category];

                // 💡💡💡 === 5. แก้ไข Logic การสร้าง/อัปเดต === 💡💡💡
                const [position] = await JobPosition.findOrCreate({
                    where: { title: data.title },
                    defaults: { 
                        title: data.title, 
                        categoryId: categoryId,
                        description: data.description, 
                        // ⭐️ เพิ่ม Field ที่ขาดไป
                        skills: data.skills, // นี่คือ JSON Array แล้ว
                        recommendedSkills: data.recommendedSkills,
                        careerPath: data.careerPath,
                        salaryRange: data.salaryRange
                    }
                });

                // อัปเดตข้อมูลเผื่อกรณีที่ Record มีอยู่แล้ว
                await position.update({ 
                    categoryId: categoryId,
                    description: data.description, 
                    // ⭐️ อัปเดต Field ที่ขาดไป
                    skills: data.skills,
                    recommendedSkills: data.recommendedSkills,
                    careerPath: data.careerPath,
                    salaryRange: data.salaryRange
                });

                positionMap[data.title] = position; 
                
                if (data.title === 'Frontend Developer') {
                    frontendPosition = position;
                }

                for (const q of data.questions) {
                    await Question.findOrCreate({
                        where: { content: q.content, positionId: position.id },
                        defaults: {
                            positionId: position.id,
                            content: q.content,
                            type: q.type,
                            role: data.title, 
                            exampleAnswerShort: q.exampleAnswerShort || null,
                            exampleAnswerLong: q.exampleAnswerLong || null,
                            relatedTopicsJson: q.relatedTopicsJson || null,
                        }
                    });
                }
                console.log(`  -> Ensured ${data.questions.length} questions for ${data.title}`);
            }

            // 4. --- สร้าง General User (เพื่อทดสอบ User Management) ---
            console.log('Creating general users for testing...');
            const USER_PASSWORD = 'user123';
            const userHashedPassword = await bcrypt.hash(USER_PASSWORD, 12);

            const generalUsers = [
                { firstName: 'Anya', lastName: 'Forger', email: 'anya@example.com', role: 'user' },
                { firstName: 'Loid', lastName: 'Forger', email: 'loid@example.com', role: 'user' },
                { firstName: 'Yor', lastName: 'Forger', email: 'yor@example.com', role: 'user' },
            ];
            
            const createdUsers = [];
            for (const u of generalUsers) {
                const [user] = await User.findOrCreate({
                    where: { email: u.email },
                    defaults: {
                        ...u,
                        password: userHashedPassword,
                    }
                });
                await user.update({ password: userHashedPassword });
                createdUsers.push(user);
            }
            console.log(`- Created ${createdUsers.length} general users.`);


            // 5. --- ⭐️ 6. แก้ไข/เพิ่ม Interview Sessions (เพื่อทดสอบ Summary Card/Avg Score) ⭐️ ---
            console.log('Creating sample interview sessions...');
            if (createdUsers.length > 0 && frontendPosition) {
                
                // Session ที่ COMPLETED ให้ User Anya (คนแรก)
                await InterviewSession.create({
                    userId: createdUsers[0].id,
                    positionId: frontendPosition.id,
                    jobTitle: frontendPosition.title,
                    status: 'COMPLETED',
                    overallScore: 85.5, 
                    overallStatus: 'PASS',
                    history: [{}, {}, {}], 
                    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 วันก่อน (2 สัปดาห์ก่อน)
                });
                
                // Session ที่ COMPLETED ให้ User Anya อีกครั้ง (เพื่อเฉลี่ยคะแนน)
                await InterviewSession.create({
                    userId: createdUsers[0].id,
                    positionId: frontendPosition.id,
                    jobTitle: frontendPosition.title,
                    status: 'COMPLETED',
                    overallScore: 75, 
                    overallStatus: 'PASS',
                  history: [{}, {}, {}],
                    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 วันก่อน (สัปดาห์ที่แล้ว)
                });

                // Session ที่ IN_PROGRESS ให้ User Yor (คนสุดท้าย)
                await InterviewSession.create({
                    userId: createdUsers[2].id,
                    positionId: frontendPosition.id,
                    jobTitle: frontendPosition.title,
                    status: 'IN_PROGRESS',
                    overallScore: null, // ไม่มีคะแนนเพราะยังไม่จบ
                    overallStatus: 'INCOMPLETE',
                    history: [{}], 
                    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 วันก่อน
                });
                
                // Session ที่ FAIL ให้ User Loid
                await InterviewSession.create({
                    userId: createdUsers[1].id, // Loid
                    positionId: frontendPosition.id,
                    jobTitle: frontendPosition.title,
                    status: 'COMPLETED',
                    overallScore: 45.0, // Fail score
                    overallStatus: 'FAIL',
                    history: [{}, {}, {}],
                    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 วันก่อน (สัปดาห์นี้)
                });
                
                // Session สำหรับตำแหน่งอื่น (Backend)
                if (positionMap['Backend Engineer']) {
                    await InterviewSession.create({
                        userId: createdUsers[0].id, // Anya
                        positionId: positionMap['Backend Engineer'].id,
                        jobTitle: positionMap['Backend Engineer'].title,
                        status: 'COMPLETED',
                        overallScore: 90.0,
                        overallStatus: 'PASS',
                        history: [{}, {}, {}],
                        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 วันก่อน
                    });
                }
        
                // Session สำหรับตำแหน่งอื่น (Marketing)
                if (positionMap['Marketing Manager']) {
                     await InterviewSession.create({
                        userId: createdUsers[2].id, // Yor
                        positionId: positionMap['Marketing Manager'].id,
                        jobTitle: positionMap['Marketing Manager'].title,
                        status: 'COMPLETED',
                        overallScore: 55.0,
                        overallStatus: 'FAIL',
                        history: [{}, {}, {}],
                        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 วันก่อน (สัปดาห์ที่แล้ว)
                    });
                }

          // 🚀 [ADD] Session สำหรับตำแหน่งใหม่ (Data Analyst)
          if (positionMap['Data Analyst']) {
               await InterviewSession.create({
                   userId: createdUsers[0].id, // Anya
                   positionId: positionMap['Data Analyst'].id,
                   jobTitle: positionMap['Data Analyst'].title,
                   status: 'COMPLETED',
                   overallScore: 88.0,
                   overallStatus: 'PASS',
                   history: [{}, {}, {}],
                   createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 วันก่อน
               });
           }

                console.log(`- Created 7 sample interview sessions for testing.`);
            }
            
            console.log('\nDatabase Seeding Complete! 🎉');
        } catch (error) {
            console.error('Database Seeding Failed:', error);
            throw error;
        } finally {
             // ⭐️ [FIX] ไม่ต้อง close connection ที่นี่ Sequelize CLI จะจัดการเอง ⭐️
             // await db.sequelize.close(); 
        }
    },
    
    down: async (queryInterface, Sequelize) => {
        // ⭐️ ฟังก์ชัน Down: ล้างข้อมูล
        // 🛡️ [สำคัญ] ต้องลบข้อมูลที่ถูกสร้างใน Up ออกไป
        await queryInterface.bulkDelete('InterviewSessions', null, {});
        await queryInterface.bulkDelete('Answers', null, {});
        await queryInterface.bulkDelete('Questions', null, {});
        await queryInterface.bulkDelete('JobPositions', null, {});
        await queryInterface.bulkDelete('Categories', null, {});
        // ⚠️ ลบ Users ที่ไม่ใช่ admin@interviewly.com และไม่ใช่ @ku.th
        // การลบแบบนี้ปลอดภัยกว่าการลบ Users ทั้งหมด
        await queryInterface.bulkDelete('Users', {
            email: { [Op.notLike]: '%@ku.th' },
            [Op.not]: { email: 'admin@interviewly.com' }
        }, {});
    }
};