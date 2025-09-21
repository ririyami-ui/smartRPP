import React from 'react';

const SplashScreen = () => {
  return (
    <div className="splash-screen">
      <img src="/logo.png" alt="Logo" className="splash-logo" style={{ filter: 'drop-shadow(0px 2px 4px rgba(0, 0, 0, 0.2))' }} />
    </div>
  );
};

export default SplashScreen;