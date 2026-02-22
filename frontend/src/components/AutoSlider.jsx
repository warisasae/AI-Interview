// src/components/AutoSlider.js

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// DATA (เหมือนเดิม)
const slides = [
  {
    id: 1,
    content: (
      <>
        <div className="h-5 bg-gray-200 rounded w-3/4 mb-4"></div>
        <div className="h-5 bg-gray-200 rounded w-full mb-4"></div>
        <div className="h-10 bg-purple-300 rounded w-1/3"></div>
      </>
    ),
  },
  {
    id: 2,
    content: (
      <>
        <div className="h-5 bg-blue-200 rounded w-1/2 mb-4"></div>
        <div className="h-5 bg-blue-200 rounded w-5/6 mb-4"></div>
        <div className="h-10 bg-blue-400 rounded w-1/4"></div>
      </>
    ),
  },
  {
    id: 3,
    content: (
      <>
        <div className="h-5 bg-green-200 rounded w-2/3 mb-4"></div>
        <div className="h-5 bg-green-200 rounded w-full mb-4"></div>
        <div className="h-10 bg-green-400 rounded w-1/2"></div>
      </>
    ),
  },
];

const slideVariants = {
  enter: { opacity: 0, scale: 1.1 },
  center: { opacity: 1, scale: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, scale: 0.8, transition: { duration: 0.3 } },
};

const AutoSlider = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-purple-100 p-8 rounded-lg shadow-inner flex justify-center items-center w-full">
      {/* Container ที่ไม่มีความสูงคงที่ */}
      <div className="relative w-full grid place-items-center">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentSlide}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            // ✅ จุดแก้ไข: เอาระยะ max-w-sm และ mx-auto ออก
            className="w-full col-start-1 row-start-1"
          >
            <div className="bg-white p-8 rounded-lg shadow-md">
              {slides[currentSlide].content}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AutoSlider;