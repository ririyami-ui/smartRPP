import React from 'react';
import { FaHistory, FaPlusCircle, FaPencilAlt, FaCog } from 'react-icons/fa';

const MenuCard = ({ icon, title, description, onClick }) => (
  <button
    onClick={onClick}
    className="
      flex flex-col items-center justify-center text-center 
      p-6 bg-white rounded-2xl shadow-lg 
      border-2 border-transparent hover:border-purple-500 hover:shadow-xl
      transform hover:-translate-y-1 transition-all duration-300
      w-full h-48 cursor-pointer focus:outline-none focus:ring-4 focus:ring-purple-400 focus:ring-opacity-50
    "
  >
    <div className="text-purple-600 mb-3">{icon}</div>
    <h3 className="text-xl font-bold text-purple-900">{title}</h3>
    <p className="text-sm text-gray-500 mt-1">{description}</p>
  </button>
);

const Dashboard = () => {
  const menuItems = [
    {
      id: 'form',
      icon: <FaPlusCircle size={40} />,
      title: 'Buat RPP Baru',
      description: 'Mulai rancang rencana pembelajaran dari awal.',
      action: () => (window.location.hash = 'form'),
    },
    {
      id: 'history',
      icon: <FaHistory size={40} />,
      title: 'Riwayat RPP',
      description: 'Lihat dan kelola RPP yang telah Anda buat.',
      action: () => (window.location.hash = 'history'),
    },
    {
      id: 'auto-soal',
      icon: <FaPencilAlt size={40} />,
      title: 'Automatic Soal',
      description: 'Buat soal secara cerdas dengan 7 Type Soal, Kartu Soal dan Kisi-kisi',
      action: () => window.open('https://app-auto-soal.web.app/', '_blank'),
    },
    {
      id: 'settings',
      icon: <FaCog size={40} />,
      title: 'Pengaturan',
      description: 'Atur kunci API Gemini Anda.',
      action: () => (window.location.hash = 'settings'),
    },
  ];

  return (
    <section className="w-full max-w-4xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
        {menuItems.map((item) => (
          <MenuCard
            key={item.id}
            icon={item.icon}
            title={item.title}
            description={item.description}
            onClick={item.action}
          />
        ))}
      </div>
    </section>
  );
};

export default Dashboard;