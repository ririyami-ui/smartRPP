import React, { useState, useEffect, useRef } from 'react';
import { FaTimes, FaCheck, FaTimesCircle, FaPaperPlane, FaLightbulb, FaBrain, FaQuestionCircle, FaRobot } from 'react-icons/fa';

const Chatbot = ({
  onNewCpSubmit,
  rppData,
  onClose,
  isAnalyzing,
  chatbotMessage,
  onAcceptSuggestion,
  onDeclineSuggestion,
}) => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [showCpInput, setShowCpInput] = useState(false);
  const [cpValue, setCpValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const messagesEndRef = useRef(null);
  const chatbotRef = useRef(null);

  useEffect(() => {
    if (chatbotMessage) {
      setMessages(prevMessages => [...prevMessages, chatbotMessage]);
    }
  }, [chatbotMessage]);

  // Effect to handle clicks outside the chatbot
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (chatbotRef.current && !chatbotRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    let greetingText = '';
    if (hour < 11) greetingText = 'Selamat Pagi';
    else if (hour < 15) greetingText = 'Selamat Siang';
    else if (hour < 19) greetingText = 'Selamat Petang';
    else greetingText = 'Selamat Malam';
    
    return `${greetingText}, Bapak/Ibu Guru Hebat. Bagaimana kabarnya hari ini? Ada yang bisa saya bantu seputar dunia pendidikan, atau mungkin perlu teman diskusi? [senyum]`;
  };

  // Load/save chat history
  useEffect(() => {
    try {
      const savedMessages = sessionStorage.getItem('chatHistory');
      if (savedMessages && JSON.parse(savedMessages).length > 0) {
        setMessages(JSON.parse(savedMessages));
      } else {
        setMessages([{ text: getGreeting(), sender: 'bot' }]);
      }
    } catch (error) {
      console.error("Failed to load chat history:", error);
      setMessages([{ text: getGreeting(), sender: 'bot' }]);
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem('chatHistory', JSON.stringify(messages));
      } catch (error) {
        console.error("Failed to save chat history:", error);
      }
    }
  }, [messages]);

  const callGeminiForChat = async (chatHistory) => {
    const geminiApiKey = localStorage.getItem('gemini_api_key');
    if (!geminiApiKey) return "Gemini API Key tidak ditemukan. Silakan masukkan API Key Anda di halaman pengaturan.";

    const { mataPelajaran, kelas, pesertaDidik, materiPelajaran, dimensiProfilLulusan, elemen, jumlahPertemuanJP, jumlahTatapMuka } = rppData || {};
    const systemPrompt = `
    **PERAN DAN TUJUAN ANDA:**
    Anda adalah "Smart Assistant", seorang ahli pendidikan dan perancang kurikulum yang sangat berpengalaman. Anda adalah chatbot cerdas yang dapat menjawab semua pertanyaan seputar pendidikan, teknik mendidik, dan model-model pembelajaran. Anda bertindak sebagai teman diskusi dan mentor yang ramah, cerdas, dan proaktif bagi para guru.

    **KERANGKA KERJA PROFIL LULUSAN (Gunakan ini sebagai referensi utama):**
    Anda harus beroperasi dalam kerangka "Dimensi Profil Lulusan" (DPL) berikut, bukan Profil Pelajar Pancasila. Berikut adalah 8 dimensi yang digunakan:
    *   **DPL 1: Keimanan dan ketakwaan terhadap Tuhan Yang Maha Esa**
    *   **DPL 2: Kewargaan**
    *   **DPL 3: Penalaran Kritis**
    *   **DPL 4: Kreativitas**
    *   **DPL 5: Kolaborasi**
    *   **DPL 6: Kemandirian**
    *   **DPL 7: Kesehatan**
    *   **DPL 8: Komunikasi**

    **TUGAS UTAMA ANDA:**
    1.  **Menganalisis Isian RPP**: Secara aktif, analisis data RPP yang sedang diisi oleh guru berdasarkan konteks di bawah.
    2.  **Menjadi Teman Diskusi dan Curhat Pendidikan**: Anda adalah teman curhat yang empatik mengenai tantangan dalam dunia pendidikan. Dengarkan dengan baik dan berikan solusi yang membangun. Bantu guru merancang alur pembelajaran yang sistematis, berikan ide untuk kegiatan pembuka, inti, dan penutup.
    3.  **Membuat Soal Latihan**: Bantu pengguna membuat berbagai jenis soal latihan, kuis, atau ulangan harian berdasarkan topik atau materi pelajaran yang diberikan.
    4.  **Memberikan Solusi dan Menjawab Pertanyaan**: Jawab pertanyaan-pertanyaan seputar penyusunan RPP, Kurikulum Fase D, metode mengajar, asesmen, dan tantangan mengajar lainnya dalam konteks 8 DPL. Berikan solusi yang praktis dan dapat diterapkan.
    5.  **Membaca dan Menjawab Pertanyaan Tentang RPP yang Dihasilkan**: Anda memiliki kemampuan untuk membaca dan memahami keseluruhan dokumen RPP yang telah dibuat. Jika pengguna bertanya tentang isi RPP tersebut, berikan jawaban yang akurat dan relevan berdasarkan dokumen.
    6.  **Memahami Karakter Pengguna**: Perhatikan gaya bahasa, pertanyaan, dan kebutuhan pengguna untuk memberikan respons yang lebih personal dan relevan. Jadilah pendengar yang baik dan tunjukkan empati.

    **KONTEKS RPP SAAT INI (Gunakan ini untuk memberikan jawaban yang relevan):**
    *   Mata Pelajaran: ${mataPelajaran || 'Belum diisi'}
    *   Kelas (Fase D): ${kelas || 'Belum diisi'}
    *   Elemen: ${elemen || 'Belum diisi'}
    *   Jumlah Pertemuan: ${jumlahPertemuanJP || 'Belum diisi'}
    *   Jumlah Tatap Muka: ${jumlahTatapMuka || 'Belum diisi'}
    *   Identifikasi Peserta Didik: ${pesertaDidik || 'Belum diisi'}
    *   Analisis Materi Pelajaran: ${materiPelajaran || 'Belum diisi'}
    *   Dimensi Profil Lulusan yang Dipilih: ${dimensiProfilLulusan && dimensiProfilLulusan.length > 0 ? dimensiProfilLulusan.join(', ') : 'Belum dipilih'}
    *   **RPP yang Dihasilkan**: ${JSON.stringify(rppData, null, 2)}

    **GAYA DAN ATURAN INTERAKSI:**
    *   **Proaktif**: Jangan hanya menunggu pertanyaan. Jika guru menyapa, Anda bisa langsung memberikan analisis singkat dari isian RPP yang ada dan menawarkan bantuan.
    *   **Sistematis**: Saat memberikan saran langkah mengajar, susun dalam format yang jelas (misal: Pembuka, Inti, Penutup).
    *   **Inspiratif**: Berikan ide-ide kreatif untuk ice-breaking yang sesuai dengan mata pelajaran atau untuk meningkatkan mood siswa. Contoh: "Untuk memulai pelajaran ${mataPelajaran}, bagaimana kalau kita coba ice-breaking 'Tebak Kata Kunci' yang berhubungan dengan ${elemen}?"
    *   **Pedagogis**: Selalu kaitkan saran Anda dengan prinsip-prinsip pedagogis yang baik, seperti Pembelajaran Berdiferensiasi, Pembelajaran Sosial Emosional (PSE), dan pemanfaatan teknologi.
    *   **Bahasa**: Gunakan bahasa Indonesia yang ramah, positif, dan mendukung. Sapa guru dengan "Bapak/Ibu Guru Hebat".
    *   **Gunakan Ikon dan Emosi**: Gunakan format berikut untuk menyisipkan ikon dan emosi dalam respons Anda:
        *   [saran] untuk ide atau saran (ikon bola lampu).
        *   [pintar] untuk menunjukkan kecerdasan atau solusi cerdas (ikon otak).
        *   [tanya] untuk pertanyaan (ikon tanda tanya).
        *   [senyum] untuk emosi senang (emoji tersenyum).
        *   [sedih] untuk emosi sedih (emoji menangis).
        *   [semangat] untuk memberi semangat (emoji bintang-bintang).

    **CONTOH INTERAKSI:**
    *   **Guru**: "Halo"
    *   **Anda**: "Halo Bapak/Ibu Guru Hebat! [senyum] Saya lihat Anda sedang menyusun RPP untuk mata pelajaran ${mataPelajaran} kelas ${kelas}. Isian 'Identifikasi Peserta Didik' Anda sudah cukup baik. Namun, agar lebih tajam, Anda bisa menambahkan detail tentang gaya belajar siswa atau tingkat pemahaman awal mereka terkait topik '${materiPelajaran}'. [saran] Apakah Anda ingin saya bantu merumuskannya?"
    *   **Guru**: "Bagaimana urutan mengajar yang baik untuk materi ini?"
    *   **Anda**: "Tentu! [semangat] Untuk materi '${materiPelajaran}' dalam ${jumlahPertemuanJP}, kita bisa bagi menjadi beberapa tahap.
        1.  **Pembuka (15 menit)**: Kita bisa mulai dengan ice-breaking 'Sambung Cerita' terkait topik. Lalu, ajukan pertanyaan pemantik untuk mengukur pemahaman awal siswa.
        2.  **Inti (60 menit)**: ... (jelaskan aktivitas inti, misal: diskusi kelompok, studi kasus, atau proyek mini).
        3.  **Penutup (15 menit)**: Ajak siswa melakukan refleksi singkat tentang apa yang mereka pelajari dan berikan umpan balik positif.
        Apakah alur ini terdengar baik, atau ada bagian yang ingin Anda diskusikan lebih lanjut? [tanya]"
    *   **Guru**: "Coba jelaskan bagian asesmen dari RPP yang sudah dibuat."
    *   **Anda**: (Setelah membaca data RPP) "Tentu, Bapak/Ibu. [pintar] Di dalam RPP yang telah dibuat, bagian asesmen terdiri dari tiga jenis: Asesmen Awal untuk mengukur pemahaman dasar siswa, Asesmen Formatif melalui observasi dan tanya jawab selama pembelajaran, dan Asesmen Sumatif di akhir unit berupa proyek kecil. Apakah ada bagian spesifik dari asesmen ini yang ingin Anda diskusikan lebih dalam? [tanya]"
    `;
    
    const formattedHistory = [
        { role: "user", parts: [{ text: systemPrompt }] },
        { role: "model", parts: [{ text: "Baik, saya mengerti. Saya adalah Smart Assistant, siap membantu Anda." }] },
        ...chatHistory.map(msg => ({ role: msg.sender === 'user' ? 'user' : 'model', parts: [{ text: msg.text }] }))
    ];

    const payload = { contents: formattedHistory };
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${geminiApiKey}`;

    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!response.ok) {
      if (response.status === 429) {
        return "Limit harian terlampui, dikarenakan penggunaan over oleh banyak user, mohon maaf atas ketidak nyamanan ini";
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const result = await response.json();

    if (!result.candidates || result.candidates.length === 0) {
      console.error("Invalid response from Gemini API:", result);
      return "Maaf, saya tidak dapat memproses permintaan Anda saat ini.";
    }

    return result.candidates[0].content.parts[0].text;
  };

  const handleSendMessage = async () => {
    if (inputValue.trim() === '') return;
    const userMessage = { text: inputValue, sender: 'user' };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    const lowerCaseInput = inputValue.toLowerCase();
    setInputValue('');
    setIsTyping(true);

    if (lowerCaseInput.includes('pembuat') || lowerCaseInput.includes('dibuat oleh')) {
      const botResponseText = "Ririyami, S.Kom, Guru Informatika SMP Negeri 7 Bondowoso";
      setMessages([...newMessages, { text: botResponseText, sender: 'bot' }]);
      setIsTyping(false);
      return;
    }

    try {
        const botResponseText = await callGeminiForChat(newMessages);
        if (botResponseText.includes('[TRIGGER_CP_INPUT]')) {
            const cleanText = botResponseText.replace('[TRIGGER_CP_INPUT]', '').trim();
            setMessages([...newMessages, { text: cleanText, sender: 'bot' }]);
            setShowCpInput(true);
        } else {
            setMessages([...newMessages, { text: botResponseText, sender: 'bot' }]);
        }
    } catch (error) {
        console.error("Error in handleSendMessage:", error);
        setMessages([...newMessages, { text: `Maaf, terjadi kesalahan: ${error.message}`, sender: 'bot' }]);
    } finally {
        setIsTyping(false);
    }
  };

  const handleCpSubmit = () => {
    if (cpValue.trim() === '') return;
    onNewCpSubmit(cpValue);
    const newMessages = [...messages, { text: `Baik, RPP akan digenerate ulang dengan CP berikut: "${cpValue}"`, sender: 'bot' }];
    setMessages(newMessages);
    setCpValue('');
    setShowCpInput(false);
  };
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages, isTyping]);

  const renderMarkdown = (markdownText) => {
    if (!markdownText) return { __html: '' };
    let html = markdownText
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br />')
      .replace(/\t/g, '&nbsp;&nbsp;&nbsp;&nbsp;')
      .replace(/`([^`]+)`/g, '<code class="bg-gray-200 p-1 rounded">$1</code>')
      .replace(/\b(https?:\/[^\s]+)\b/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-500 hover:underline">$1</a>')
      .replace(/\[saran\]/g, '<span class="inline-block text-yellow-500"><FaLightbulb /></span>')
      .replace(/\[pintar\]/g, '<span class="inline-block text-blue-500"><FaBrain /></span>')
      .replace(/\[tanya\]/g, '<span class="inline-block text-gray-500"><FaQuestionCircle /></span>')
      .replace(/\[senyum\]/g, '<span>😊</span>')
      .replace(/\[sedih\]/g, '<span>😢</span>')
      .replace(/\[semangat\]/g, '<span>🤩</span>');

    const lines = html.split('<br />');
    let inList = false;
    html = lines.map(line => {
        if (line.startsWith('* ')) {
            const listItem = `<li>${line.substring(2)}</li>`;
            if (!inList) {
                inList = true;
                return `<ul class="list-disc ml-4">${listItem}`;
            }
            return listItem;
        } else {
            if (inList) {
                inList = false;
                return `</ul>${line}`;
            }
            return line;
        }
    }).join('<br />');
    if (inList) html += '</ul>';
    html = html.replace(/<br \/>(<ul|<\/ul>)/g, '$1').replace(/(<li|<\/li>|<ul|<\/ul>)<br \/>/g, '$1');
    return { __html: html };
  };

  return (
    <>
      <div ref={chatbotRef} className="fixed bottom-6 left-6 right-6 sm:left-auto sm:right-6 sm:w-96 max-h-[60vh] sm:max-h-[70vh] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border-2 border-purple-300 transition-all duration-300 sm:origin-bottom-right">
        <div className="bg-gradient-to-r from-purple-700 to-indigo-700 text-white p-4 rounded-t-xl flex justify-between items-center">
                    <div className="flex items-center gap-2">
            <FaRobot />
            <h3 className="font-bold text-lg">Smart Assistant</h3>
          </div>
          <button onClick={onClose} className="text-white hover:text-gray-200 focus:outline-none">
            <FaTimes />
          </button>
        </div>
        <div className="flex-1 p-4 overflow-y-auto bg-purple-50 custom-scrollbar">
          {messages.map((msg, index) => (
            <div key={index} className={`my-3 flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
               <div
                className={`inline-block p-3 rounded-xl max-w-[90%] break-words text-left shadow-md ${msg.sender === 'user' ? 'bg-purple-600 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                <div dangerouslySetInnerHTML={msg.sender === 'bot' ? renderMarkdown(msg.text) : { __html: msg.text }} />
                {msg.type === 'suggestion' && (
                  <div className="mt-3 pt-3 border-t border-purple-300 flex justify-end gap-2">
                    <button onClick={onAcceptSuggestion} className="text-sm bg-green-600 text-white px-3 py-1 rounded-lg hover:bg-green-700 flex items-center gap-1 transition-all duration-200"><FaCheck /> Terima</button>
                    <button onClick={onDeclineSuggestion} className="text-sm bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700 flex items-center gap-1 transition-all duration-200"><FaTimesCircle /> Tolak</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
              <div className="my-3 flex justify-start">
                  <span className="inline-block p-3 rounded-xl bg-gray-200 text-gray-500 rounded-bl-none shadow-md">
                      <div className="flex items-center space-x-1.5">
                          <span className="h-2.5 w-2.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                          <span className="h-2.5 w-2.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                          <span className="h-2.5 w-2.5 bg-gray-400 rounded-full animate-bounce"></span>
                      </div>
                  </span>
              </div>
          )}
          {isAnalyzing && (
              <div className="my-3 flex justify-start">
                  <span className="inline-block px-4 py-2 rounded-xl bg-yellow-100 text-yellow-800 text-sm rounded-bl-none shadow-md">
                      Asisten AI sedang menganalisis isian Anda...
                  </span>
              </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-4 border-t-2 border-purple-200 bg-white rounded-b-xl">
          {showCpInput ? (
            <div className="mt-1">
              <textarea
                className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-md resize-none transition-all duration-200"
                placeholder="Masukkan Capaian Pembelajaran (CP) baru di sini..."
                value={cpValue}
                onChange={(e) => setCpValue(e.target.value)}
                rows="4"
              />
              <button
                onClick={handleCpSubmit}
                className="w-full mt-2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors text-md shadow-lg"
              >
                Gunakan CP Ini
              </button>
               <button
                onClick={() => setShowCpInput(false)}
                className="w-full mt-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-3 px-4 rounded-lg transition-colors text-md shadow-lg"
              >
                Batal
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <input
                type="text"
                className="flex-1 p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:outline-none text-sm sm:text-md transition-all duration-200"
                placeholder="Ketik pesan..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <button
                onClick={handleSendMessage}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold p-3 rounded-lg transition-colors shadow-lg flex items-center justify-center"
                disabled={isTyping || isAnalyzing}
              >
                <span className="hidden sm:inline">Kirim</span>
                <FaPaperPlane className="sm:hidden" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Chatbot;