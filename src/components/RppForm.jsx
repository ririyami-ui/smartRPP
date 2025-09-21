// src/components/RppForm.jsx
import React from 'react';
import { bahasaDaerahOptions, dimensiPancasilaOptions, jpDurations } from '../utils/constants';

function RppForm({
  sekolah, setSekolah,
  namaGuru, setNamaGuru,
  mataPelajaran, setMataPelajaran,
  bahasaDaerah, setBahasaDaerah,
  kelas, setKelas,
  elemen, setElemen,
  jumlahPertemuanJP, setJumlahPertemuanJP,
  jumlahTatapMuka, setJumlahTatapMuka,
  pesertaDidik, setPesertaDidik,
  materiPelajaran, setMateriPelajaran,
  dimensiPancasila, setDimensiPancasila,
  isLoading,
  generateRppContent
}) {
  const totalDurasi = jumlahPertemuanJP ? jpDurations[jumlahPertemuanJP] : 0;

  const handleDimensiPancasilaChange = (e) => {
    const { value, checked } = e.target;
    if (checked) {
      setDimensiPancasila((prev) => [...prev, value]);
    } else {
      setDimensiPancasila((prev) => prev.filter((dimensi) => dimensi !== value));
    }
  };

  return (
    <section className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold text-blue-700 mb-6 border-b-2 border-blue-200 pb-3">Form Input RPP</h2>

      <div className="space-y-5">
        {/* Input Sekolah */}
        <div className="form-group">
          <label htmlFor="sekolah" className="block text-sm font-medium text-gray-700 mb-1">Sekolah <span className="text-red-500">*</span></label>
          <input
            type="text"
            id="sekolah"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={sekolah}
            onChange={(e) => setSekolah(e.target.value)}
            // placeholder="SMP Negeri 7 Bondowoso" // Placeholder dihapus
            required
          />
        </div>

        {/* Input Nama Guru */}
        <div className="form-group">
          <label htmlFor="namaGuru" className="block text-sm font-medium text-gray-700 mb-1">Nama Guru <span className="text-red-500">*</span></label>
          <input
            type="text"
            id="namaGuru"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={namaGuru}
            onChange={(e) => setNamaGuru(e.target.value)}
            // placeholder="Ririyami, S.Kom" // Placeholder dihapus
            required
          />
        </div>

        {/* Dropdown Mata Pelajaran */}
        <div className="form-group">
          <label htmlFor="mataPelajaran" className="block text-sm font-medium text-gray-700 mb-1">Mata Pelajaran <span className="text-red-500">*</span></label>
          <select
            id="mataPelajaran"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={mataPelajaran}
            onChange={(e) => {
              setMataPelajaran(e.target.value);
              if (e.target.value !== 'Bahasa Daerah') {
                setBahasaDaerah(''); // Reset bahasa daerah jika bukan "Bahasa Daerah"
              }
            }}
            required
          >
            <option value="">Pilih Mata Pelajaran</option>
            <option value="Pendidikan Agama dan Budi Pekerti">Pendidikan Agama dan Budi Pekerti</option>
            <option value="Pendidikan Pancasila">Pendidikan Pancasila</option>
            <option value="Bahasa Indonesia">Bahasa Indonesia</option>
            <option value="Matematika">Matematika</option>
            <option value="Ilmu Pengetahuan Alam (IPA)">Ilmu Pengetahuan Alam (IPA)</option>
            <option value="Ilmu Pengetahuan Sosial (IPS)">Ilmu Pengetahuan Sosial (IPS)</option>
            <option value="Bahasa Inggris">Bahasa Inggris</option>
            <option value="Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)">Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)</option>
            <option value="Informatika">Informatika</option>
            <option value="Prakarya">Prakarya</option>
            <option value="Seni Musik">Seni Musik</option>
            <option value="Seni Rupa">Seni Rupa</option>
            <option value="Seni Teater">Seni Teater</option>
            <option value="Seni Tari">Seni Tari</option>
            <option value="Bahasa Daerah">Bahasa Daerah</option>
          </select>
        </div>

        {/* Dropdown Bahasa Daerah (muncul kondisional) */}
        {mataPelajaran === 'Bahasa Daerah' && (
          <div className="form-group">
            <label htmlFor="bahasaDaerah" className="block text-sm font-medium text-gray-700 mb-1">Pilih Bahasa Daerah <span className="text-red-500">*</span></label>
            <select
              id="bahasaDaerah"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
              value={bahasaDaerah}
              onChange={(e) => setBahasaDaerah(e.target.value)}
              required
            >
              <option value="">Pilih Bahasa Daerah</option>
              {bahasaDaerahOptions.map((lang) => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
          </div>
        )}

        {/* Dropdown Kelas */}
        <div className="form-group">
          <label htmlFor="kelas" className="block text-sm font-medium text-gray-700 mb-1">Kelas (Fase D) <span className="text-red-500">*</span></label>
          <select
            id="kelas"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={kelas}
            onChange={(e) => setKelas(e.target.value)}
            required
          >
            <option value="">Pilih Kelas</option>
            <option value="VII">VII</option>
            <option value="VIII">VIII</option>
            <option value="IX">IX</option>
          </select>
        </div>

        {/* Input Elemen */}
        <div className="form-group">
          <label htmlFor="elemen" className="block text-sm font-medium text-gray-700 mb-1">Elemen <span className="text-red-500">*</span></label>
          <input
            type="text"
            id="elemen"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={elemen}
            onChange={(e) => setElemen(e.target.value)}
            placeholder="Memahami konsep bilangan bulat dan operasinya"
            required
          />
        </div>

        {/* Dropdown Jumlah Pertemuan */}
        <div className="form-group">
          <label htmlFor="jumlahPertemuanJP" className="block text-sm font-medium text-gray-700 mb-1">Jumlah Pertemuan (JP) <span className="text-red-500">*</span></label>
          <select
            id="jumlahPertemuanJP"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={jumlahPertemuanJP}
            onChange={(e) => setJumlahPertemuanJP(e.target.value)}
            required
          >
            <option value="">Pilih Jumlah JP</option>
            <option value="2 JP">2 JP</option>
            <option value="3 JP">3 JP</option>
            <option value="4 JP">4 JP</option>
          </select>
        </div>

        {/* Dropdown Jumlah Tatap Muka (muncul kondisional) */}
        {jumlahPertemuanJP && (
          <div className="form-group">
            <label htmlFor="jumlahTatapMuka" className="block text-sm font-medium text-gray-700 mb-1">Jumlah Tatap Muka <span className="text-red-500">*</span></label>
            <select
              id="jumlahTatapMuka"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
              value={jumlahTatapMuka}
              onChange={(e) => setJumlahTatapMuka(e.target.value)}
              required
            >
              <option value="">Pilih Jumlah Tatap Muka</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
            {totalDurasi > 0 && (
              <p className="text-sm text-gray-600 mt-2">Total Durasi: {totalDurasi} menit</p>
            )}
          </div>
        )}
      </div>

      <h3 className="text-xl font-bold text-blue-700 mt-8 mb-4 border-b-2 border-blue-200 pb-2">Identifikasi</h3>
      <div className="space-y-5">
        {/* Textarea Peserta Didik */}
        <div className="form-group">
          <label htmlFor="pesertaDidik" className="block text-sm font-medium text-gray-700 mb-1">Peserta Didik <span className="text-red-500">*</span></label>
          <textarea
            id="pesertaDidik"
            rows="3"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={pesertaDidik}
            onChange={(e) => setPesertaDidik(e.target.value)}
            placeholder="Identifikasi kesiapan peserta didik sebelum belajar, seperti pengetahuan awal, minat, latar belakang, dan kebutuhan belajar."
            required
          ></textarea>
        </div>

        {/* Textarea Materi Pelajaran */}
        <div className="form-group">
          <label htmlFor="materiPelajaran" className="block text-sm font-medium text-gray-700 mb-1">Materi Pelajaran <span className="text-red-500">*</span></label>
          <textarea
            id="materiPelajaran"
            rows="3"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition duration-200"
            value={materiPelajaran}
            onChange={(e) => setMateriPelajaran(e.target.value)}
            placeholder="Analisis materi pelajaran seperti jenis pengetahuan, relevansi, tingkat kesulitan, integrasi nilai dan karakter, dll."
            required
          ></textarea>
        </div>

        {/* Checkbox Dimensi Profil Pelajar Pancasila */}
        <div className="form-group">
          <label className="block text-sm font-medium text-gray-700 mb-2">Dimensi Profil Pelajar Pancasila</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {dimensiPancasilaOptions.map((option) => (
              <div key={option} className="flex items-center">
                <input
                  type="checkbox"
                  id={option.replace(/\s/g, '')}
                  name="dimensiPancasila"
                  value={option}
                  checked={dimensiPancasila.includes(option)}
                  onChange={handleDimensiPancasilaChange}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor={option.replace(/\s/g, '')} className="ml-2 text-sm text-gray-700">{option}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tombol Aksi */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <button
          onClick={generateRppContent}
          className={`w-full sm:w-1/2 py-3 px-6 rounded-md text-lg font-semibold transition-all duration-300
            ${isLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg'}`}
          disabled={isLoading}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Membuat RPP...
            </span>
          ) : (
            'Buat RPP Otomatis'
          )}
        </button>
        <button
          onClick={() => {
            setSekolah('');
            setNamaGuru('');
            setMataPelajaran('');
            setBahasaDaerah('');
            setKelas('');
            setElemen('');
            setJumlahPertemuanJP('');
            setJumlahTatapMuka('');
            setPesertaDidik('');
            setMateriPelajaran('');
            setDimensiPancasila([]);
          }}
          className="w-full sm:w-1/2 py-3 px-6 rounded-md text-lg font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all duration-300 shadow-md hover:shadow-lg"
        >
          Bersihkan Form
        </button>
      </div>
    </section>
  );
}

export default RppForm;
