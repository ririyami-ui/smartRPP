// src/components/Settings.jsx
import React, { useState } from 'react';

const Settings = ({ showMessage }) => {
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');

  const handleSave = () => {
    localStorage.setItem('gemini_api_key', apiKey);
    showMessage('API Key berhasil disimpan! Silakan muat ulang halaman untuk menggunakan kunci yang baru.');
  };

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Settings</h2>
      <div className="mb-4">
        <label htmlFor="api-key" className="block text-sm font-medium text-gray-700">
          Gemini API Key
        </label>
        <input
          type="text"
          id="api-key"
          className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
      </div>
      <button
        onClick={handleSave}
        className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
      >
        Save
      </button>
    </div>
  );
};

export default Settings;
