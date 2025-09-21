import React, { useEffect, useState } from 'react';
import { FaGraduationCap } from 'react-icons/fa'; // Import icon

const WelcomeScreen = ({ onFinish }) => {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true);
      // After fade out animation, call onFinish to hide the component
      const hideTimer = setTimeout(() => {
        onFinish();
      }, 1000); // Duration of fade-out animation
      return () => clearTimeout(hideTimer);
    }, 3000); // Display for 3 seconds before fading out

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 flex flex-col items-center justify-center text-center bg-gradient-to-br from-purple-500 to-purple-700 text-white transition-opacity duration-1000 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}>
      <FaGraduationCap className="text-white text-8xl mb-6 animate-bounce" /> {/* Large icon */}
      <img src="/logo.png" alt="App Logo" className="h-24 mb-4" style={{ filter: 'drop-shadow(0px 2px 4px rgba(0, 0, 0, 0.2))' }} /> {/* Adjust size as needed */}
      <h1 className="text-4xl font-extrabold tracking-wide opacity-0 animate-text-fade-in-up" style={{ animationDelay: '0.5s', animationDuration: '1s' }}>Smart RPP Deeplearning</h1>
      <p className="text-lg mt-2 opacity-0 animate-text-fade-in-down" style={{ animationDelay: '1s', animationDuration: '1s' }}>Smart teaching in your hands</p>
    </div>
  );
};

export default WelcomeScreen;
