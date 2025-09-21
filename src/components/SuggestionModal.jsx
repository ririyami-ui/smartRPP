// src/components/SuggestionModal.jsx
import React from 'react';
import { FaLightbulb, FaCheck, FaTimes } from 'react-icons/fa';

function SuggestionModal({ suggestion, onAccept, onDecline }) {
  if (!suggestion) return null;

  return (
    <div className="fixed inset-0 bg-gray-800 bg-opacity-60 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-2xl shadow-2xl max-w-md w-full transform transition-all duration-300 scale-95 hover:scale-100">
        <div className="flex items-center mb-4">
          <FaLightbulb className="text-yellow-400 text-4xl mr-4" />
          <h2 className="text-2xl font-bold text-gray-800">Saran dari Asisten AI</h2>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <p className="text-base text-gray-700 text-left">{suggestion.suggestion}</p>
        </div>
        <p className="text-sm text-gray-500 mt-4 text-left">
            Apakah Anda ingin menerapkan saran ini ke dalam form RPP Anda?
        </p>
        <div className="flex justify-end space-x-4 mt-6">
          <button
            onClick={onDecline}
            className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-semibold flex items-center gap-2 transition-colors"
          >
            <FaTimes /> Tolak
          </button>
          <button
            onClick={onAccept}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-bold flex items-center gap-2 transition-colors shadow-md"
          >
            <FaCheck /> Terima
          </button>
        </div>
      </div>
    </div>
  );
}

export default SuggestionModal;
