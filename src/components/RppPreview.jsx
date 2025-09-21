// src/components/RppPreview.jsx
import React from 'react';

function RppPreview({
  rppGenerated,
  error,
  formInput,
  generatedContent,
  downloadRppDoc
}) {
  const {
    sekolah, namaGuru, mataPelajaran, bahasaDaerah, kelas, elemen,
    jumlahPertemuanJP, jumlahTatapMuka, totalDurasi, pesertaDidik,
    materiPelajaran, dimensiPancasila
  } = formInput;

  const {
    desainPembelajaranAI, pengalamanBelajarAI, asesmenPembelajaranAI,
    rubrikPenilaianAI, lkpdAI, materiPembelajaranAI, glosariumAI,
    daftarPustakaAI
  } = generatedContent;

  // Helper function to render Markdown text to JSX
    const renderMarkdown = (markdownText) => {
      if (!markdownText) return null;

      const parseLine = (line) => {
        // Escape HTML to prevent XSS
        const escapeHtml = (unsafe) => {
          return unsafe
           .replace(/&/g, "&amp;")
           .replace(/</g, "&lt;")
           .replace(/>/g, "&gt;")
           .replace(/"/g, "&quot;")
           .replace(/'/g, "&#039;");
        }

        // Process bold and italics
        line = escapeHtml(line);
        line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        line = line.replace(/\*(.*?)\*/g, '<em>$1</em>');

        return <span dangerouslySetInnerHTML={{ __html: line }} />;
      };

      const lines = markdownText.split('\n');
      const elements = [];
      let listType = null; // 'ul' or 'ol'
      let listItems = [];

      const flushList = () => {
        if (listItems.length > 0) {
          if (listType === 'ul') {
            elements.push(<ul key={elements.length} className="list-disc ml-6">{listItems}</ul>);
          } else {
            elements.push(<ol key={elements.length} className="list-decimal ml-6">{listItems}</ol>);
          }
          listItems = [];
        }
        listType = null;
      };

      lines.forEach((line, index) => {
        if (line.startsWith('### ')) {
          flushList();
          elements.push(<h3 key={index} className="text-xl font-semibold mt-4 mb-2">{parseLine(line.substring(4))}</h3>);
        } else if (line.startsWith('## ')) {
          flushList();
          elements.push(<h2 key={index} className="text-2xl font-bold mt-6 mb-3">{parseLine(line.substring(3))}</h2>);
        } else if (line.match(/^\s*\*\s/)) { // Unordered list
          if (listType !== 'ul') {
            flushList();
            listType = 'ul';
          }
          listItems.push(<li key={index}>{parseLine(line.replace(/^\s*\*\s/, ''))}</li>);
        } else if (line.match(/^\s*\d+\.\s/)) { // Ordered list
          if (listType !== 'ol') {
            flushList();
            listType = 'ol';
          }
          listItems.push(<li key={index}>{parseLine(line.replace(/^\s*\d+\.\s/, ''))}</li>);
        } else {
          flushList();
          if (line.trim() !== '') {
            elements.push(<p key={index} className="mb-1">{parseLine(line)}</p>);
          }
        }
      });

      flushList(); // Add any remaining list items

      return elements;
    };

  return (
    <section className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold text-blue-700 mb-6 border-b-2 border-blue-200 pb-3">Preview RPP</h2>

      {/* Tampilan Error */}
      {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">{error}</div>}

      {/* Pesan jika RPP belum dihasilkan */}
      {!rppGenerated ? (
        <div className="text-left text-gray-500 py-20">
          <p>Isi form di samping untuk membuat RPP Anda.</p>
          <p>Hasil RPP akan muncul di sini.</p>
        </div>
      ) : (
        <div className="prose max-w-none">
          <h1 className="text-3xl font-extrabold text-blue-800 mb-2">RENCANA PELAKSANAAN PEMBELAJARAN</h1>
          <h2 className="text-2xl font-bold text-blue-700 mb-6">PENDEKATAN DEEP LEARNING</h2>
          <hr className="my-6 border-blue-200" />

          {/* Identifikasi */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">Identifikasi</h3>
          <table className="min-w-full divide-y divide-gray-200 mb-6"><tbody>
              {sekolah && (
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Nama Sekolah:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{sekolah}</td></tr>
              )}
              {namaGuru && (
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Nama Guru:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{namaGuru}</td></tr>
              )}
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Mata Pelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{mataPelajaran}{mataPelajaran === 'Bahasa Daerah' && bahasaDaerah ? ` (${bahasaDaerah})` : ''}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Jenjang / Kelas:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{kelas}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Elemen:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{elemen}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Jumlah Pertemuan:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{jumlahPertemuanJP}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Jumlah Tatap Muka:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{jumlahTatapMuka}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Identifikasi Peserta didik:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{pesertaDidik}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Materi Pelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{materiPelajaran}</td></tr>
              <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Dimensi Profil Lulusan:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">
                  <ul className="list-disc ml-4">
                    {dimensiPancasila.map((d, i) => <li key={i}>{d}</li>)}
                  </ul>
                </td></tr>
            </tbody>
          </table>
          <hr className="my-6 border-blue-200" />

          {/* Desain Pembelajaran */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">Desain Pembelajaran</h3>
          {desainPembelajaranAI ? (
            <table className="min-w-full divide-y divide-gray-200 mb-6"><tbody>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Capaian Pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{desainPembelajaranAI.capaianPembelajaran}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Lintas Disiplin Ilmu:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{desainPembelajaranAI.lintasDisiplinIlmu}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Tujuan Pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">
                    <ul className="list-disc ml-4">
                      {desainPembelajaranAI.tujuanPembelajaran.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Praktik Pedagogik:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{desainPembelajaranAI.praktikPedagogis}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Kemitraan Pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{desainPembelajaranAI.kemitraanPembelajaran}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Lingkungan Pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{desainPembelajaranAI.lingkunganPembelajaran}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Pemanfaatan Digital:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{desainPembelajaranAI.pemanfaatanDigital}</td></tr>
              </tbody>
            </table>
          ) : <p className="text-gray-500">Menunggu AI menghasilkan Desain Pembelajaran...</p>}
          <hr className="my-6 border-blue-200" />

          {/* Pengalaman Belajar */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">Pengalaman Belajar</h3>
          {pengalamanBelajarAI ? (
            <>
              <p className="font-bold text-base mb-2">LANGKAH-LANGKAH PEMBELAJARAN</p>
              <table className="min-w-full divide-y divide-gray-200 mb-6"><tbody>
                  <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/4">AWAL (Berkesadaran, Bermakna) (Alokasi: {pengalamanBelajarAI.awal.alokasi})</td><td className="px-4 py-2 text-sm text-gray-900 w-3/4">{pengalamanBelajarAI.awal.deskripsi}</td></tr>
                  <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/4">INTI (Berkesadaran, Bermakna, Menggembirakan) (Alokasi: {pengalamanBelajarAI.inti.alokasi})</td><td className="px-4 py-2 text-sm text-gray-900 w-3/4"></td></tr> {/* Empty column */}
                  <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/4">Memahami</td><td className="px-4 py-2 text-sm text-gray-900 w-3/4">{pengalamanBelajarAI.inti.memahami}</td></tr>
                  <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/4">Mengaplikasi</td><td className="px-4 py-2 text-sm text-gray-900 w-3/4">{pengalamanBelajarAI.inti.mengaplikasi}</td></tr>
                  <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/4">Merefleksi</td><td className="px-4 py-2 text-sm text-gray-900 w-3/4">{pengalamanBelajarAI.inti.merefleksi}</td></tr>
                  <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/4">PENUTUP (Alokasi: {pengalamanBelajarAI.penutup.alokasi})</td><td className="px-4 py-2 text-sm text-gray-900 w-3/4">{pengalamanBelajarAI.penutup.deskripsi}</td></tr>
                </tbody>
              </table>
            </>
          ) : <p className="text-gray-500">Menunggu AI menghasilkan Pengalaman Belajar...</p>}
          <hr className="my-6 border-blue-200" />

          {/* Asesmen Pembelajaran */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">Asesment Pembelajaran</h3>
          {asesmenPembelajaranAI ? (
            <table className="min-w-full divide-y divide-gray-200 mb-6"><tbody>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Asesmen awal pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{asesmenPembelajaranAI.asesmenAwal}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Asesmen proses pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{asesmenPembelajaranAI.asesmenProses}</td></tr>
                <tr><td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-700 w-1/3">Asesmen akhir pembelajaran:</td><td className="px-4 py-2 text-sm text-gray-900 w-2/3">{asesmenPembelajaranAI.asesmenAkhir}</td></tr>
              </tbody>
            </table>
          ) : <p className="text-gray-500">Menunggu AI menghasilkan Asesmen Pembelajaran...</p>}
          <hr className="my-6 border-blue-200" />

          {/* Lampiran */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">Lampiran:</h3>
          <h4 className="text-lg font-bold text-blue-600 mb-2">RUBLIK PENILAIAN</h4>
          {rubrikPenilaianAI ? (
            Object.entries(rubrikPenilaianAI).map(([aspek, data]) => (
              <div key={aspek} className="mb-8">
                <h5 className="text-md font-bold text-blue-600 mb-2">{aspek.charAt(0).toUpperCase() + aspek.slice(1)}</h5>
                {data.rubrik && data.rubrik.length > 0 ? (
                  <>
                    {data.rubrik.map((rubrik, index) => (
                      <div key={index} className="mb-6 p-4 border border-gray-200 rounded-md bg-gray-50">
                        <p className="font-semibold text-lg mb-2">Indikator {index + 1}: {rubrik.indikator}</p>
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-100">
                            <tr><th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">Skor</th><th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-5/6">Deskripsi</th></tr>
                          </thead><tbody>
                            {rubrik.kriteria.map((k, kIndex) => (
                              <tr key={kIndex}><td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{k.skor}</td><td className="px-4 py-2 text-sm text-gray-900">{k.deskripsi}</td></tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                    {data.rumusPenilaian && (
                      <div className="mt-4">
                        <p className="font-semibold">Rumus Penilaian:</p>
                        <p>{data.rumusPenilaian}</p>
                      </div>
                    )}
                  </>
                ) : <p className="text-gray-500">Data rubrik untuk aspek {aspek} tidak tersedia.</p>}
              </div>
            ))
          ) : <p className="text-gray-500">Menunggu AI menghasilkan Rubrik Penilaian...</p>}
          <hr className="my-6 border-blue-200" />

          <h4 className="text-lg font-bold text-blue-600 mb-2">LKPD</h4>
          {lkpdAI ? (
            <>
              <h5 className="text-base font-semibold mt-4">Soal Pilihan Ganda:</h5>
              <ol className="list-decimal ml-6">
                {lkpdAI.pilihanGanda.map((soal, index) => (
                  <li key={index} className="mb-2">
                    <p>{soal.soal}</p>
                    <ul className="list-none ml-4">
                      {soal.opsi.map((opt, optIndex) => (
                        <li key={optIndex}>{opt}</li>
                      ))}
                    </ul>
                    <p className="font-medium">Kunci Jawaban: {soal.jawaban}</p>
                  </li>
                ))}
              </ol>
              <h5 className="text-base font-semibold mt-4">Soal Uraian:</h5>
              <ol className="list-decimal ml-6">
                {lkpdAI.uraian.map((soal, index) => (
                  <li key={index} className="mb-2">
                    <p>{soal.soal}</p>
                  </li>
                ))}
              </ol>
              <h5 className="text-base font-semibold mt-4">Soal Uraian Studi Kasus Harian:</h5>
              <ol className="list-decimal ml-6">
                {lkpdAI.studiKasusHarian.map((kasus, index) => (
                  <li key={index} className="mb-2">
                    <p><strong>Kasus:</strong> {kasus.kasus}</p>
                    <p><strong>Pertanyaan:</strong> {kasus.pertanyaan}</p>
                  </li>
                ))}
              </ol>
            </>
          ) : <p className="text-gray-500">Menunggu AI menghasilkan LKPD...</p>}
          <hr className="my-6 border-blue-200" />

          <h4 className="text-lg font-bold text-blue-600 mb-2">MATERI PEMBELAJARAN</h4>
          {materiPembelajaranAI ? renderMarkdown(materiPembelajaranAI) : <p className="text-gray-500">Menunggu AI menghasilkan Materi Pembelajaran...</p>}
          <hr className="my-6 border-blue-200" />

          {/* Glosarium */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">H. GLOSARIUM</h3>
          {glosariumAI && glosariumAI.length > 0 ? (
            <ul className="list-disc ml-6">
              {glosariumAI.map((item, index) => (
                <li key={index}><strong>{item.istilah}:</strong> {item.definisi}</li>
              ))}
            </ul>
          ) : <p className="text-gray-500">Menunggu AI menghasilkan Glosarium...</p>}
          <hr className="my-6 border-blue-200" />

          {/* Daftar Pustaka */}
          <h3 className="text-xl font-bold text-blue-700 mb-3">I. DAFTAR PUSTAKA</h3>
          {daftarPustakaAI ? renderMarkdown(daftarPustakaAI) : <p className="text-gray-500">Menunggu AI menghasilkan Daftar Pustaka...</p>}
          <hr className="my-6 border-blue-200" />

          {/* Tombol Download RPP */}
          <button
            onClick={downloadRppDoc}
            className={`w-full mt-8 py-3 px-6 rounded-md text-lg font-semibold transition-all duration-300
              ${!rppGenerated ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700 shadow-md hover:shadow-lg'}`}
            disabled={!rppGenerated}
          >
            Download RPP (.doc)
          </button>
        </div>
      )}
    </section>
  );
}

export default RppPreview;
