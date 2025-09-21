import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import WelcomeScreen from './components/WelcomeScreen';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';

import { FaRobot, FaFileAlt, FaHistory, FaPlusCircle, FaSchool, FaUserTie, FaBook, FaChalkboardTeacher, FaGraduationCap, FaClock, FaUsers, FaLightbulb, FaCheckSquare, FaInfoCircle, FaPencilRuler, FaBookOpen, FaClipboardCheck } from 'react-icons/fa'; // Import icons
// Import fungsi dari firebase.js service
import { saveRppToFirestore, initFirebase, getRppsForUser, deleteRppFromFirestore } from './services/firebase';
// Import fungsi dari docxGenerator.js
import { generateRppDoc } from './utils/docxGenerator';
// Import constants
import { bahasaDaerahOptions, dimensiProfilLulusanOptions } from './utils/constants';
// Import komponen Chatbot
import Chatbot from './components/Chatbot';
import { callGeminiAPI } from './services/gemini';


// Variabel global yang disediakan oleh lingkungan Canvas
// const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(true);
  
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null); // Keep auth instance for direct access if needed
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rppGenerated, setRppGenerated] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [savedRpps, setSavedRpps] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef(null);
  const [showHelpText, setShowHelpText] = useState(false); // New state for help text
  const [robotState, setRobotState] = useState('idle'); // idle, thinking, sleeping
  const sleepTimeoutRef = useRef(null);

  const resetSleepTimeout = useCallback(() => {
    if (sleepTimeoutRef.current) {
      clearTimeout(sleepTimeoutRef.current);
    }
    setRobotState('idle');
    sleepTimeoutRef.current = setTimeout(() => {
      setRobotState('sleeping');
    }, 120000); // 2 minutes of inactivity
  }, []);

  useEffect(() => {
    resetSleepTimeout();
    window.addEventListener('mousemove', resetSleepTimeout);
    window.addEventListener('keydown', resetSleepTimeout);

    return () => {
      window.removeEventListener('mousemove', resetSleepTimeout);
      window.removeEventListener('keydown', resetSleepTimeout);
      if (sleepTimeoutRef.current) {
        clearTimeout(sleepTimeoutRef.current);
      }
    };
  }, [resetSleepTimeout]);

  // Efek untuk menangani navigasi berbasis hash
  useEffect(() => {
    const handleHashChange = () => {
      // Ambil hash dari URL dan hapus karakter '#'
      const hash = window.location.hash.replace('#', '');
      if (hash === 'form' || hash === 'history' || hash === 'settings') {
        setActiveTab(hash);
      } else {
        // Default ke dashboard jika hash kosong atau tidak dikenal
        setActiveTab('dashboard');
      }
    };

    // Tambahkan listener untuk event hashchange (saat tombol back/forward ditekan)
    window.addEventListener('hashchange', handleHashChange);
    // Panggil sekali saat komponen dimuat untuk sinkronisasi state dengan URL awal
    handleHashChange();

    // Hapus listener saat komponen di-unmount
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []); // Array dependensi kosong agar hanya berjalan sekali saat mount

  useEffect(() => {
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (window.location.hash !== '#dashboard') {
        window.location.hash = 'dashboard';
      } else {
        CapacitorApp.exitApp();
      }
    });

    return () => {
      CapacitorApp.removeAllListeners('backButton');
    };
  }, []);

  useEffect(() => {
    const thinkingInterval = setInterval(() => {
      if (document.hidden) return; // Don't animate if tab is not visible
      setRobotState('thinking');
      setTimeout(() => {
        setRobotState('idle');
      }, 2000); // Thinking animation lasts for 2 seconds
    }, 15000);

    return () => clearInterval(thinkingInterval);
  }, []);


  useEffect(() => {
    const interval = setInterval(() => {
      setShowHelpText(true);
      const timer = setTimeout(() => {
        setShowHelpText(false);
      }, 3000);
      return () => clearTimeout(timer);
    }, 20000); // Repeat every 20 seconds (3s show + 17s hide)

    return () => clearInterval(interval);
  }, []);

  // States untuk Form Input
  const [sekolah, setSekolah] = useState('');
  const [namaGuru, setNamaGuru] = useState('');
  const [mataPelajaran, setMataPelajaran] = useState('');
  const [bahasaDaerah, setBahasaDaerah] = useState('');
  const [kelas, setKelas] = useState('');
  const [elemen, setElemen] = useState('');
  const [jumlahPertemuanJP, setJumlahPertemuanJP] = useState('');
  const [jumlahTatapMuka, setJumlahTatapMuka] = useState('');
  const [pesertaDidik, setPesertaDidik] = useState('');
  const [materiPelajaran, setMateriPelajaran] = useState('');
  const [dimensiProfilLulusan, setDimensiProfilLulusan] = useState([]);

  const tatapMukaOptions = useMemo(() => {
    if (jumlahPertemuanJP === '5 JP') {
      return [{ value: '2', label: '2' }];
    } else if (jumlahPertemuanJP === '6 JP') {
      return [{ value: '', label: 'Pilih Jumlah Tatap Muka' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }];
    } else {
      return [{ value: '', label: 'Pilih Jumlah Tatap Muka' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }];
    }
  }, [jumlahPertemuanJP]);

  // States untuk konten RPP yang dihasilkan AI
  const [desainPembelajaranAI, setDesainPembelajaranAI] = useState(null);
  const [pengalamanBelajarAI, setPengalamanBelajarAI] = useState([]); // Changed to array
  const [asesmenPembelajaranAI, setAsesmenPembelajaranAI] = useState(null);
  const [rubrikPenilaianAI, setRubrikPenilaianAI] = useState(null);
  const [lkpdAI, setLkpdAI] = useState(null);
  const [materiPembelajaranAI, setMateriPembelajaranAI] = useState('');
  const [glosariumAI, setGlosariumAI] = useState(null);
  const [daftarPustakaAI, setDaftarPustakaAI] = useState('');

  // Hitung total durasi berdasarkan pilihan JP dan Tatap Muka
  const jpValue = parseInt(jumlahPertemuanJP, 10) || 0;
  const tatapMukaValue = parseInt(jumlahTatapMuka, 10) || 0;
  let totalDurasi = 0;

  if (jumlahPertemuanJP === '5 JP') {
    totalDurasi = 5 * 40; // 200 minutes for 5 JP
  } else if (jumlahPertemuanJP === '6 JP') {
    totalDurasi = 6 * 40; // 240 minutes for 6 JP
  } else {
    totalDurasi = jpValue * tatapMukaValue * 40;
  }

  const showMessage = useCallback((message) => {
    setModalMessage(message);
    setShowModal(true);
  }, []);

  const fetchSavedRpps = useCallback(async (uid) => {
    if (!uid) return;
    setIsHistoryLoading(true);
    try {
      const rpps = await getRppsForUser(uid);
      setSavedRpps(rpps);
    } catch (err) {
      console.error("Error fetching RPP history:", err);
      showMessage("Gagal memuat riwayat RPP: " + err.message);
    } finally {
      setIsHistoryLoading(false);
    }
  }, [showMessage]);

  // Inisialisasi Firebase dan Autentikasi
  useEffect(() => {
    const initializeAppAndAuth = async () => {
      try {
        const { db, auth, getUserId, isAuthReady } = initFirebase();
        setDb(db);
        setAuth(auth);

        await isAuthReady;
        const currentUserId = getUserId();
        setUserId(currentUserId);
        setIsAuthReady(true);

        if (currentUserId) {
          fetchSavedRpps(currentUserId);
        }
      } catch (e) {
        console.error("Error initializing Firebase in App.jsx:", e);
        setError("Gagal menginisialisasi Firebase: " + e.message);
        showMessage("Gagal menginisialisasi Firebase: " + e.message);
        setIsAuthReady(true);
      }
    };

    initializeAppAndAuth();
  }, [fetchSavedRpps, showMessage]);

  // Hide welcome screen after a delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowWelcomeScreen(false);
    }, 4000); // 4 seconds (3s display + 1s fade-out)
    return () => clearTimeout(timer);
  }, []);

  // Fungsi untuk menutup modal
  const closeModal = () => {
    setShowModal(false);
    setModalMessage('');
  };

  // Load from localStorage on initial render
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('rppFormData');
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        setSekolah(parsedData.sekolah || '');
        setNamaGuru(parsedData.namaGuru || '');
        setMataPelajaran(parsedData.mataPelajaran || '');
        setBahasaDaerah(parsedData.bahasaDaerah || '');
        setKelas(parsedData.kelas || '');
        setElemen(parsedData.elemen || '');
        setJumlahPertemuanJP(parsedData.jumlahPertemuanJP || '');
        setJumlahTatapMuka(parsedData.jumlahTatapMuka || '');
        setPesertaDidik(parsedData.pesertaDidik || '');
        setMateriPelajaran(parsedData.materiPelajaran || '');
        setDimensiProfilLulusan(parsedData.dimensiProfilLulusan || []);
      }
    } catch (error) {
      console.error("Failed to load form data from localStorage", error);
      localStorage.removeItem('rppFormData');
    }
  }, []);

  // Save to localStorage whenever form data changes
  useEffect(() => {
    const formInput = {
      sekolah, namaGuru, mataPelajaran, bahasaDaerah, kelas, elemen,
      jumlahPertemuanJP, jumlahTatapMuka, pesertaDidik,
      materiPelajaran, dimensiProfilLulusan
    };
    try {
      localStorage.setItem('rppFormData', JSON.stringify(formInput));
    } catch (error) {
      console.error("Failed to save form data to localStorage", error);
    }
  }, [
    sekolah, namaGuru, mataPelajaran, bahasaDaerah, kelas, elemen,
    jumlahPertemuanJP, jumlahTatapMuka, pesertaDidik,
    materiPelajaran, dimensiProfilLulusan
  ]);

  // Handler untuk perubahan checkbox Dimensi Profil Lulusan
  const handleDimensiProfilLulusanChange = (e) => {
    const { value, checked } = e.target;
    if (checked) {
      setDimensiProfilLulusan((prev) => [...prev, value]);
    } else {
      setDimensiProfilLulusan((prev) => prev.filter((dimensi) => dimensi !== value));
    }
  };

  

  // Fungsi untuk memuat data RPP yang dipilih ke form dan preview
  const loadRpp = (rppData) => {
    // Set form inputs
    setSekolah(rppData.formInput.sekolah || '');
    setNamaGuru(rppData.formInput.namaGuru || '');
    setMataPelajaran(rppData.formInput.mataPelajaran || '');
    setBahasaDaerah(rppData.formInput.bahasaDaerah || '');
    setKelas(rppData.formInput.kelas || '');
    setElemen(rppData.formInput.elemen || '');
    setJumlahPertemuanJP(rppData.formInput.jumlahPertemuanJP || '');
    setJumlahTatapMuka(rppData.formInput.jumlahTatapMuka || '');
    setPesertaDidik(rppData.formInput.pesertaDidik || '');
    setMateriPelajaran(rppData.formInput.materiPelajaran || '');
    setDimensiProfilLulusan(rppData.formInput.dimensiProfilLulusan || []);

    // Set generated content
    setDesainPembelajaranAI(rppData.generatedContent.desainPembelajaranAI || null);
    setPengalamanBelajarAI(rppData.generatedContent.pengalamanBelajarAI || []);
    setAsesmenPembelajaranAI(rppData.generatedContent.asesmenPembelajaranAI || null);
    setRubrikPenilaianAI(rppData.generatedContent.rubrikPenilaianAI || null);
    setLkpdAI(rppData.generatedContent.lkpdAI || null);
    setMateriPembelajaranAI(rppData.generatedContent.materiPembelajaranAI || '');
    setGlosariumAI(rppData.generatedContent.glosariumAI || null);
    setDaftarPustakaAI(rppData.generatedContent.daftarPustakaAI || '');

    setRppGenerated(true);
    showMessage("RPP dari riwayat berhasil dimuat.");
    window.location.hash = 'form'; // Ganti hash untuk navigasi
    window.scrollTo(0, 0);
  };

  // Fungsi untuk menghapus RPP
  const handleDeleteRpp = async (rppId) => {
    if (!userId) {
      showMessage("Tidak dapat menghapus RPP, pengguna tidak terautentikasi.");
      return;
    }

    if (window.confirm("Apakah Anda yakin ingin menghapus RPP ini? Tindakan ini tidak dapat diurungkan.")) {
      try {
        await deleteRppFromFirestore(userId, rppId);
        setSavedRpps(prevRpps => prevRpps.filter(rpp => rpp.id !== rppId));
        showMessage("RPP berhasil dihapus.");
      } catch (err) {
        console.error("Error deleting RPP:", err);
        showMessage("Gagal menghapus RPP: " + err.message);
      }
    }
  };

  // This function contains the core logic for generating RPP content.
  // It's the perfect candidate to be moved to a backend service (e.g., a Firebase Cloud Function)
  // to secure the API key and improve reliability.
  const runRppGenerationSequence = async (formInput, customCp = null) => {
    const generatedContent = {};

    const basePrompt = `Sebagai seorang ahli pendidikan dan pengembang kurikulum yang memahami prinsip Pembelajaran Mendalam (Deep Learning), buatkan RPP yang berfokus pada pemahaman esensial, kritis, dan bermakna. Pastikan setiap komponen RPP mencerminkan prinsip berkesadaran (mindful), bermakna (meaningful), dan menggembirakan (joyful).\n\nData RPP:\n        Sekolah: ${formInput.sekolah}\n        Nama Guru: ${formInput.namaGuru}\n        Mata Pelajaran: ${formInput.mataPelajaran}${formInput.mataPelajaran === 'Bahasa Daerah' && formInput.bahasaDaerah ? ` (${formInput.bahasaDaerah})` : ''}\n        Kelas (Fase D): ${formInput.kelas}\n        Elemen: ${formInput.elemen}\n        Jumlah Pertemuan: ${formInput.jumlahPertemuanJP} (${formInput.jumlahTatapMuka} tatap muka)\n        Total Durasi: ${totalDurasi} menit\n        Identifikasi Peserta Didik: ${formInput.pesertaDidik}\n        Analisis Materi Pelajaran (fokus pada pengetahuan deklaratif, prosedural, dan kontekstual): ${formInput.materiPelajaran}\n        Dimensi Profil Lulusan: ${formInput.dimensiProfilLulusan.join(', ')}\n\n`;

    // 1. Desain Pembelajaran (JSON Structured)
    const desainPembelajaranSchema = {
      type: "OBJECT",
      properties: {
        capaianPembelajaran: { type: "STRING" },
        lintasDisiplinIlmu: { type: "STRING" },
        tujuanPembelajaran: {
          type: "ARRAY",
          items: { type: "STRING" }
        },
        praktikPedagogis: { type: "STRING" },
        kemitraanPembelajaran: { type: "STRING" },
        lingkunganPembelajaran: { type: "STRING" },
        pemanfaatanDigital: { type: "STRING" }
      },
      required: ["capaianPembelajaran", "lintasDisiplinIlmu", "tujuanPembelajaran", "praktikPedagogis", "kemitraanPembelajaran", "lingkunganPembelajaran", "pemanfaatanDigital"]
    };
    
    let desainPrompt;
    if (customCp) {
      desainPrompt = basePrompt + `Buatkan bagian DESAIN PEMBELAJARAN. Gunakan Capaian Pembelajaran (CP) berikut: "${customCp}". Untuk properti 'praktikPedagogis', pilih satu atau beberapa metode yang paling sesuai dari daftar berikut: Project-Based Learning (PjBL), Problem-Based Learning (PBL), Cooperative Learning, Inquiry-Based Learning, dan Differentiated Learning. Berikan penjelasan singkat untuk metode yang DIPILIH. Gabungkan nama metode dan penjelasannya menjadi satu string. Untuk properti lainnya (topik, lintas disiplin, tujuan, kemitraan, lingkungan, digital), jabarkan seperti biasa. Format sebagai JSON.`
    } else {
      desainPrompt = basePrompt + `Buatkan bagian DESAIN PEMBELAJARAN. Tentukan Capaian Pembelajaran (CP) yang spesifik untuk Fase D pada mata pelajaran "${formInput.mataPelajaran}" berdasarkan Keputusan Kepala BSKAP Kemendikbudristek Nomor 046/H/KR/2025. Untuk properti 'praktikPedagogis', pilih satu atau beberapa metode yang paling sesuai dari daftar berikut: Project-Based Learning (PjBL), Problem-Based Learning (PBL), Cooperative Learning, Inquiry-Based Learning, dan Differentiated Learning. Berikan penjelasan singkat untuk metode yang DIPILIH. Gabungkan nama metode dan penjelasannya menjadi satu string. Untuk properti lainnya (topik, lintas disiplin, tujuan, kemitraan, lingkungan, digital), jabarkan seperti biasa. Format sebagai JSON.`
    }
    
    generatedContent.desainPembelajaranAI = await callGeminiAPI(desainPrompt, desainPembelajaranSchema);
    setDesainPembelajaranAI(generatedContent.desainPembelajaranAI);

    // 2. Pengalaman Belajar (Loop for each meeting)
    const pengalamanBelajarSchema = {
      type: "OBJECT",
      properties: {
        awal: {
          type: "OBJECT",
          properties: {
            alokasi: { type: "STRING" },
            deskripsi: { type: "STRING" }
          },
          required: ["alokasi", "deskripsi"]
        },
        inti: {
          type: "OBJECT",
          properties: {
            alokasi: { type: "STRING" },
            memahami: { 
              type: "OBJECT",
              properties: {
                  deskripsi: { type: "STRING" },
                  prinsip: { type: "ARRAY", items: { type: "STRING" } }
              },
              required: ["deskripsi", "prinsip"]
            },
            mengaplikasi: { 
              type: "OBJECT",
              properties: {
                  deskripsi: { type: "STRING" },
                  prinsip: { type: "ARRAY", items: { type: "STRING" } }
              },
              required: ["deskripsi", "prinsip"]
            },
            merefleksi: { 
              type: "OBJECT",
              properties: {
                  deskripsi: { type: "STRING" },
                  prinsip: { type: "ARRAY", items: { type: "STRING" } }
              },
              required: ["deskripsi", "prinsip"]
            }
          },
          required: ["alokasi", "memahami", "mengaplikasi", "merefleksi"]
        },
        penutup: {
          type: "OBJECT",
          properties: {
            alokasi: { type: "STRING" },
            deskripsi: { type: "STRING" }
          },
          required: ["alokasi", "deskripsi"]
        }
      },
      required: ["awal", "inti", "penutup"]
    };
    
    const allPengalamanBelajar = [];
    const numTatapMuka = parseInt(formInput.jumlahTatapMuka, 10) || 1;
    for (let i = 0; i < numTatapMuka; i++) {
      const alokasiAwal = Math.round(totalDurasi / numTatapMuka * 0.15);
      const alokasiInti = Math.round(totalDurasi / numTatapMuka * 0.70);
      const alokasiPenutup = (totalDurasi / numTatapMuka) - alokasiAwal - alokasiInti;        const pengalamanPrompt = basePrompt + `Buatkan bagian PENGALAMAN BELAJAR untuk Pertemuan ke-${i + 1} dari ${numTatapMuka} total pertemuan. Alokasi waktu: AWAL ${alokasiAwal} menit, INTI ${alokasiInti} menit, PENUTUP ${alokasiPenutup} menit. Berdasarkan metode yang telah dipilih di bagian 'praktikPedagogis' sebelumnya, rancang aktivitas yang mengintegrasikan sintaks dari metode tersebut. Dalam deskripsi aktivitas di bagian INTI (Memahami, Mengaplikasi, Merefleksi), sebutkan secara eksplisit sintaks/tahapan dari model yang digunakan (contoh: 'Tahap 1 PjBL: Penentuan Pertanyaan Mendasar'). Tentukan juga prinsip yang relevan (berkesadaran, bermakna, menggembirakan). Format sebagai JSON.`
      const pengalamanResult = await callGeminiAPI(pengalamanPrompt, pengalamanBelajarSchema);
      allPengalamanBelajar.push(pengalamanResult);
    }
    generatedContent.pengalamanBelajarAI = allPengalamanBelajar;
    setPengalamanBelajarAI(allPengalamanBelajar);

    // 3. Asesmen Pembelajaran (JSON Structured)
    const asesmenSchema = {
      type: "OBJECT",
      properties: {
        asesmenAwal: { type: "STRING" },
        asesmenProses: { type: "STRING" },
        asesmenAkhir: { type: "STRING" }
      },
      required: ["asesmenAwal", "asesmenProses", "asesmenAkhir"]
    };
    const asesmenPrompt = basePrompt + `Buatkan bagian ASESMEN PEMBELAJARAN, yang mencakup Asesmen Awal (diagnostik), Asesmen Proses (formatif), dan Asesmen Akhir (sumatif). Format sebagai JSON.`
    generatedContent.asesmenPembelajaranAI = await callGeminiAPI(asesmenPrompt, asesmenSchema);
    setAsesmenPembelajaranAI(generatedContent.asesmenPembelajaranAI);

    // 4. Rubrik Penilaian (JSON Array of Objects)
    const rubrikSchema = {
      type: "OBJECT",
      properties: {
        pengetahuan: {
          type: "OBJECT",
          properties: {
            rubrik: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  indikator: { type: "STRING" },
                  kriteria: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        skor: { type: "NUMBER" },
                        deskripsi: { type: "STRING" }
                      },
                      required: ["skor", "deskripsi"]
                    }
                  }
                },
                required: ["indikator", "kriteria"]
              }
            },
            rumusPenilaian: { type: "STRING" }
          },
          required: ["rubrik", "rumusPenilaian"]
        },
        keterampilan: {
          type: "OBJECT",
          properties: {
            rubrik: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  indikator: { type: "STRING" },
                  kriteria: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        skor: { type: "NUMBER" },
                        deskripsi: { type: "STRING" }
                      },
                      required: ["skor", "deskripsi"]
                    }
                  }
                },
                required: ["indikator", "kriteria"]
              }
            },
            rumusPenilaian: { type: "STRING" }
          },
          required: ["rubrik", "rumusPenilaian"]
        },
        sikap: {
          type: "OBJECT",
          properties: {
            rubrik: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  indikator: { type: "STRING" },
                  kriteria: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        skor: { type: "NUMBER" },
                        deskripsi: { type: "STRING" }
                      },
                      required: ["skor", "deskripsi"]
                    }
                  }
                },
                required: ["indikator", "kriteria"]
              }
            },
            rumusPenilaian: { type: "STRING" }
          },
          required: ["rubrik", "rumusPenilaian"]
        }
      },
      required: ["pengetahuan", "keterampilan", "sikap"]
    };
    const rubrikPrompt = basePrompt + `Buatkan RUBRIK PENILAIAN yang mencakup tiga aspek: Pengetahuan, Keterampilan, dan Sikap.\n\nKonteks:\n- **Materi Pembelajaran:** ${formInput.materiPelajaran}\n- **Identifikasi Peserta Didik:** ${formInput.pesertaDidik}\n- **LKPD:** ${JSON.stringify(lkpdAI)}\n\nInstruksi:\n1.  **Rubrik Pengetahuan:** Buatlah indikator dan kriteria penilaian untuk mengukur pemahaman siswa terhadap materi pembelajaran. Indikator harus mengacu pada konsep-konsep kunci dari materi.\n2.  **Rubrik Keterampilan:** Buatlah indikator dan kriteria penilaian untuk mengukur kemampuan siswa dalam menerapkan pengetahuan dan keterampilan yang relevan, seperti yang ditargetkan dalam LKPD. Indikator harus terkait langsung dengan kegiatan di LKPD.\n3.  **Rubrik Sikap:** Buatlah indikator dan kriteria penilaian untuk mengukur sikap siswa, seperti yang tercermin dalam Dimensi Profil Lulusan (${formInput.dimensiProfilLulusan.join(', ')}). Contoh sikap: kerja sama, kreativitas, berpikir kritis.\n\nSetiap rubrik harus memiliki minimal 2 indikator. Setiap indikator memiliki kriteria penilaian dengan skor 1-4 dan deskripsi yang jelas.\nSertakan juga 'rumusPenilaian' untuk menghitung nilai akhir.\n\nFormat sebagai JSON.`
    generatedContent.rubrikPenilaianAI = await callGeminiAPI(rubrikPrompt, rubrikSchema);
    setRubrikPenilaianAI(generatedContent.rubrikPenilaianAI);

    // 5. LKPD (JSON Structured)
    const lkpdSchema = {
      type: "OBJECT",
      properties: {
        tujuan: { type: "STRING", description: "Tujuan dari lembar kerja peserta didik ini." },
        kegiatan: {
          type: "ARRAY",
          description: "Kumpulan kegiatan berbasis cerita, kasus, proyek, atau penelitian.",
          items: {
            type: "OBJECT",
            properties: {
              judul: { type: "STRING", description: "Judul kegiatan." },
              jenis: { type: "STRING", description: "Jenis kegiatan (misal: Studi Kasus, Proyek, Penelitian Sederhana)." },
              cerita: { type: "STRING", description: "Latar belakang cerita atau skenario." },
              tantangan: { type: "STRING", description: "Tantangan, masalah, atau tugas inti yang harus diselesaikan." },
              langkah: { type: "ARRAY", items: {type: "STRING"}, description: "Langkah-langkah pengerjaan." },
              pertanyaanReflektif: { type: "ARRAY", items: {type: "STRING"}, description: "Pertanyaan untuk memandu refleksi siswa." },
            },
            required: ["judul", "jenis", "cerita", "tantangan", "langkah", "pertanyaanReflektif"]
          }
        }
      },
      required: ["tujuan", "kegiatan"]
    };
    const lkpdPrompt = basePrompt + `Buatkan bagian LEMBAR KERJA PESERTA DIDIK (LKPD).\n    1.  Tentukan satu 'tujuan' pembelajaran yang jelas untuk LKPD ini.\n    2.  Buatkan 2 'kegiatan' yang relevan dengan materi dan kehidupan sehari-hari siswa. Setiap kegiatan harus disesuaikan dengan praktik pedagogis yang dipilih dan berisi tantangan penyelesaian masalah, proyek, atau penelitian.\n    3.  Setiap kegiatan harus memiliki 'judul', 'jenis' (Studi Kasus, Proyek, dll.), 'cerita' (latar belakang), 'tantangan' (masalah inti), 'langkah' (langkah-langkah pengerjaan), dan 'pertanyaanReflektif'.\n    Format sebagai JSON.`
    generatedContent.lkpdAI = await callGeminiAPI(lkpdPrompt, lkpdSchema);
    setLkpdAI(generatedContent.lkpdAI);

    // 6. Materi Pembelajaran (Markdown Text)
    const materiPrompt = `Buatkan materi pembelajaran untuk mata pelajaran "${formInput.mataPelajaran}" dengan materi "${formInput.materiPelajaran}" untuk kelas ${formInput.kelas} dan elemen "${formInput.elemen}".\n      Materi harus disajikan secara mendalam namun sesuai dengan tingkat pemahaman kognitif siswa di kelas ${formInput.kelas}.\n      Fokuskan pada pemahaman yang esensial, menggabungkan pengetahuan deklaratif (mengetahui apa), prosedural (mengetahui bagaimana), dan kontekstual (mengetahui mengapa).\n      Hanya hasilkan konten materi. Jangan sertakan pengantar, penutup, atau kalimat pembuka/penutup lainnya.\n      Gunakan format Markdown (gunakan heading ### untuk sub-bagian, dan bullet point * untuk daftar).`;
    generatedContent.materiPembelajaranAI = await callGeminiAPI(materiPrompt);
    setMateriPembelajaranAI(generatedContent.materiPembelajaranAI);

    // 7. Glosarium (JSON Array of Objects)
    const glosariumSchema = {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          istilah: { type: "STRING" },
          definisi: { type: "STRING" }
        },
        required: ["istilah", "definisi"]
      }
    };
    const glosariumPrompt = basePrompt + `Buatkan daftar istilah penting dari materi "${materiPelajaran}" dengan definisi singkat yang jelas. Format sebagai JSON array of objects.`
    generatedContent.glosariumAI = await callGeminiAPI(glosariumPrompt, glosariumSchema);
    setGlosariumAI(generatedContent.glosariumAI);

    // 8. Daftar Pustaka (Markdown Text)
    const daftarPustakaPrompt = `Hanya hasilkan daftar pustaka yang relevan untuk RPP dengan materi "${materiPelajaran}" untuk kelas ${kelas}, mencakup referensi dari buku, jurnal, dan sumber resmi Kemendikbud. Format setiap entri dalam gaya APA (American Psychological Association) terbaru. Jangan sertakan kalimat pengantar, penutup, atau kalimat pembuka/penutup lainnya. Format sebagai daftar bullet point Markdown.`;
    generatedContent.daftarPustakaAI = await callGeminiAPI(daftarPustakaPrompt);
    setDaftarPustakaAI(generatedContent.daftarPustakaAI);

    return generatedContent;
  };

  // Fungsi utama untuk menghasilkan konten RPP menggunakan AI
  const generateRppContent = async (customCp = null) => {
    // Batasi penyimpanan RPP hingga 5
    if (savedRpps.length >= 5) {
      showMessage("Penyimpanan RPP sudah penuh (Maksimal 5). Harap hapus salah satu RPP di Riwayat untuk menyimpan yang baru.");
      return;
    }

    const formInput = {
      sekolah, namaGuru, mataPelajaran, bahasaDaerah, kelas, elemen,
      jumlahPertemuanJP, jumlahTatapMuka, pesertaDidik,
      materiPelajaran, dimensiProfilLulusan
    };

    if (!isAuthReady || !userId) {
      showMessage("Firebase belum siap. Mohon tunggu sebentar.");
      return;
    }

    // Menggunakan objek formInput yang baru dibuat untuk validasi
    if (!formInput.sekolah || !formInput.namaGuru || !formInput.mataPelajaran || !formInput.kelas || !formInput.elemen || !formInput.jumlahPertemuanJP || !formInput.jumlahTatapMuka || !formInput.pesertaDidik || !formInput.materiPelajaran) {
      showMessage("Mohon lengkapi semua bidang wajib pada Form Input dan Identifikasi.");
      return;
    }

    if (formInput.dimensiProfilLulusan.length === 0) {
      showMessage("Mohon pilih minimal satu Dimensi Profil Lulusan.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setRppGenerated(false);
    setElapsedTime(0);

    timerRef.current = setInterval(() => {
      setElapsedTime((prevTime) => prevTime + 1);
    }, 1000);

    try {
      const generatedContent = await runRppGenerationSequence(formInput, customCp);

      // Simpan data RPP ke Firestore
      if (db && userId) {
        const rppData = {
          userId: userId,
          timestamp: new Date(),
          formInput,
          generatedContent
        };
        await saveRppToFirestore(rppData);
        showMessage("RPP berhasil dibuat dan disimpan!");
        setRppGenerated(true);
        fetchSavedRpps(userId); // Muat ulang riwayat setelah menyimpan
      } else {
        showMessage("Firebase belum siap, RPP tidak dapat disimpan.");
      }

    } catch (err) {
      console.error("Error generating RPP:", err);
      setError(err.message);
      showMessage(err.message);
    } finally {
      setIsLoading(false);
      clearInterval(timerRef.current);
    }
  };

  const handleNewCpSubmit = (newCp) => {
    setIsChatbotOpen(false);
    generateRppContent(newCp);
  };

  const handleSuggestionAccept = (suggestion) => {
    if (!suggestion || !suggestion.field || !suggestion.value) {
      return;
    }

    switch (suggestion.field) {
      case 'pesertaDidik':
        setPesertaDidik(suggestion.value);
        break;
      case 'materiPelajaran':
        setMateriPelajaran(suggestion.value);
        break;
      case 'elemen':
        setElemen(suggestion.value);
        break;
      default:
        console.warn(`Unknown suggestion field: ${suggestion.field}`);
        return; // Do nothing if the field is not recognized
    }

    showMessage(`Saran untuk kolom '${suggestion.field}' telah diterapkan.`);
  };

  // Fungsi untuk mengunduh RPP dalam format .docx
  const downloadRppDoc = async () => {
    if (!rppGenerated) {
      showMessage("Mohon generate RPP terlebih dahulu.");
      return;
    }

    const rppData = {
      formInput: {
        sekolah, namaGuru, mataPelajaran, bahasaDaerah, kelas, elemen,
        jumlahPertemuanJP, jumlahTatapMuka, totalDurasi, pesertaDidik,
        materiPelajaran, dimensiProfilLulusan
      },
      generatedContent: {
        desainPembelajaranAI, pengalamanBelajarAI, asesmenPembelajaranAI,
        rubrikPenilaianAI, lkpdAI, materiPembelajaranAI, glosariumAI,
        daftarPustakaAI
      }
    };

    try {
      const blob = await generateRppDoc(rppData);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `RPP_${mataPelajaran}_Kelas${kelas}_${new Date().toISOString().slice(0, 10)}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showMessage("RPP berhasil diunduh!");
    } catch (err) {
      console.error("Error downloading DOCX:", err);
      showMessage("Gagal mengunduh RPP. Silakan coba lagi.");
    }
  };

  // Fungsi untuk merender teks Markdown ke JSX
  const renderMarkdown = (markdownText) => {
    if (!markdownText) return null;
    const lines = markdownText.split('\n');
    return lines.map((line, index) => {
      // Mengganti **teks** dengan <strong>teks</strong>
      let renderedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      // Mengganti *teks* dengan <em>teks</em> (untuk italic, jika ada)
      renderedLine = renderedLine.replace(/\*(.*?)\*/g, '<em>$1</em>');

      if (renderedLine.startsWith('### ')) {
        // Menggunakan dangerouslySetInnerHTML karena sudah ada tag HTML (<strong>, <em>)
        return <h3 key={index} className="text-xl font-semibold mt-4 mb-2" dangerouslySetInnerHTML={{ __html: renderedLine.substring(4) }} />;
      } else if (renderedLine.startsWith('## ')) {
        return <h2 key={index} className="text-2xl font-bold mt-6 mb-3" dangerouslySetInnerHTML={{ __html: renderedLine.substring(3) }} />;
      } else if (renderedLine.startsWith('* ')) {
        // Hapus karakter bullet Markdown dan biarkan CSS yang menangani bullet
        return <li key={index} className="ml-4 list-disc" dangerouslySetInnerHTML={{ __html: renderedLine.substring(2) }} />;
      } else {
        return <p key={index} className="mb-1" dangerouslySetInnerHTML={{ __html: renderedLine }} />;
      }
    });
  };

  const renderRubric = (title, rubricData) => {
    if (!rubricData || !rubricData.rubrik || rubricData.rubrik.length === 0) {
      return <p className="text-gray-500">Data rubrik {title} tidak tersedia.</p>;
    }
    return (
      <div className="mb-8">
        <h4 className="text-xl font-bold text-purple-800 mb-4">{title}</h4>
        {rubricData.rubrik.map((rubrik, index) => (
          <div key={index} className="mb-6 p-4 border-2 border-purple-200 rounded-xl bg-gray-50">
            <p className="font-semibold text-lg mb-3 text-purple-900">Indikator {index + 1}: {rubrik.indikator}</p>
            <table className="min-w-full divide-y-2 divide-purple-200 border-2 border-purple-200">
              <thead className="bg-purple-100">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-md font-semibold text-purple-800 uppercase tracking-wider w-1/6">Skor</th>
                  <th scope="col" className="px-6 py-3 text-left text-md font-semibold text-purple-800 uppercase tracking-wider w-5/6">Deskripsi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y-2 divide-purple-200">
                {rubrik.kriteria.map((k, kIndex) => (
                  <tr key={kIndex}>
                    <td className="px-6 py-3 whitespace-nowrap text-md text-gray-900 font-bold">{k.skor}</td>
                    <td className="px-6 py-3 text-md text-gray-900">{k.deskripsi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        {rubricData.rumusPenilaian && (
          <div className="mt-6 p-4 border-2 border-purple-200 rounded-xl bg-purple-50">
            <p className="font-semibold text-purple-800">Rumus Penilaian:</p>
            <p className="text-gray-700 mt-1">{rubricData.rumusPenilaian}</p>
          </div>
        )}
      </div>
    );
  };

  const renderDashboard = () => (
    <div className="p-4 sm:p-6">
      <Dashboard />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 to-purple-200 font-inter text-gray-800">
      {showWelcomeScreen ? (
        <WelcomeScreen onFinish={() => setShowWelcomeScreen(false)} />
      ) : (
        <div>
          <div className="flex-grow">
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 z-50 w-full bg-white p-4 shadow-md flex justify-center items-center h-24">
              <div className="flex items-center gap-3">
                <img src="/logo.png" alt="App Logo" className="h-10 sm:h-12" style={{ filter: 'drop-shadow(0px 2px 4px rgba(0, 0, 0, 0.2))' }} />
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-purple-900">
                    Smart RPP Deeplearning
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Smart teaching in your hands<br/>Versi 1.8.2
                  </p>
                </div>
              </div>
            </header>
            <div className="h-32"></div>
            

            {/* Modal untuk pesan notifikasi */}
            {showModal && (
              <div className="fixed inset-0 bg-gray-800 bg-opacity-60 flex items-center justify-center z-50">
                <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full text-center transform transition-all duration-300 scale-105">
                  <p className="text-xl font-semibold mb-6 text-gray-700">{modalMessage}</p>
                  <button
                    onClick={closeModal}
                    className="px-8 py-3 bg-purple-700 text-white rounded-lg hover:bg-purple-800 focus:outline-none focus:ring-4 focus:ring-purple-400 focus:ring-opacity-50 transition-all duration-300 transform hover:scale-105"
                  >
                    OK
                  </button>
                </div>
              </div>
            )}

            <main className="container mx-auto p-2 sm:p-4">
              {/* Dashboard / Back Button */}
              <div className="my-4">
                {activeTab !== 'dashboard' && (
                  <button
                    onClick={() => (window.location.hash = 'dashboard')}
                    className="text-purple-700 font-semibold flex items-center gap-2 mb-4"
                  >
                    &larr; Kembali ke Dashboard
                  </button>
                )}
              </div>

              {/* Tab Content */}
              {activeTab === 'dashboard' && renderDashboard()}

              {activeTab === 'settings' && (
                <section className={`bg-white p-4 sm:p-8 rounded-2xl shadow-xl mb-8`}>
                  <h2 className="text-3xl font-bold text-purple-800 mb-6 border-b-2 border-purple-200 pb-4">Pengaturan</h2>
                  <Settings showMessage={showMessage} />
                </section>
              )}

              {activeTab === 'history' && (
                <section className={`bg-white p-4 sm:p-8 rounded-2xl shadow-xl mb-8`}>
                  <h2 className="text-3xl font-bold text-purple-800 mb-6 border-b-2 border-purple-200 pb-4">Riwayat RPP</h2>
                  {isHistoryLoading ? (
                    <p className="text-gray-500">Memuat riwayat...</p>
                  ) : savedRpps.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {savedRpps.map((rpp) => (
                        <div key={rpp.id} className="border-2 border-purple-200 rounded-xl p-6 flex flex-col justify-between hover:shadow-lg transition-shadow duration-300">
                          <div>
                            <p className="font-bold text-xl text-purple-900">{rpp.formInput.mataPelajaran}</p>
                            <p className="text-md text-gray-700">Kelas: {rpp.formInput.kelas}</p>
                            <p className="text-sm text-gray-500 mt-2">
                              Dibuat pada: ${new Date(rpp.timestamp.seconds * 1000).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
                            </p>
                          </div>
                          <div className="mt-6 flex space-x-3">
                            <button
                              onClick={() => loadRpp(rpp)}
                              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 font-semibold transition-all duration-200"
                            >
                              Lihat & Edit
                            </button>
                            <button
                              onClick={() => handleDeleteRpp(rpp.id)}
                              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 font-semibold transition-all duration-200"
                              title="Hapus RPP"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-10">Anda belum memiliki riwayat RPP.</p>
                  )}
                </section>
              )}

              {activeTab === 'form' && (
                <div className={`lg:grid lg:grid-cols-2 lg:gap-10`}>
                    {/* Form Section */}
                    <section className="bg-white p-4 sm:p-8 rounded-2xl shadow-xl">
                      <h2 className="text-3xl font-bold text-purple-800 mb-8 border-b-2 border-purple-200 pb-4">Form Input</h2>
                      <div className="space-y-8">
                        <fieldset className="border-2 border-purple-200 p-6 rounded-xl">
                          <legend className="text-xl font-bold text-purple-700 px-2">Informasi Dasar</legend>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            {/* Input Sekolah */}
                            <div className="form-group">
                              <label htmlFor="sekolah" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaSchool className="text-purple-600" /> Sekolah <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                id="sekolah"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={sekolah}
                                onChange={(e) => setSekolah(e.target.value)}
                                placeholder="Isikan sekolah anda disini"
                                required
                              />
                            </div>

                            {/* Input Nama Guru */}
                            <div className="form-group">
                              <label htmlFor="namaGuru" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaUserTie className="text-purple-600" /> Nama Guru <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                id="namaGuru"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={namaGuru}
                                onChange={(e) => setNamaGuru(e.target.value)}
                                placeholder="Isikan nama lengkap anda"
                                required
                              />
                            </div>
                          </div>
                        </fieldset>

                        <fieldset className="border-2 border-purple-200 p-6 rounded-xl">
                          <legend className="text-xl font-bold text-purple-700 px-2">Detail Pembelajaran</legend>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            {/* Dropdown Mata Pelajaran */}
                            <div className="form-group">
                              <label htmlFor="mataPelajaran" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaBook className="text-purple-600" /> Mata Pelajaran <span className="text-red-500">*</span>
                              </label>
                              <select
                                id="mataPelajaran"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={mataPelajaran}
                                onChange={(e) => {
                                  setMataPelajaran(e.target.value);
                                  if (e.target.value !== 'Bahasa Daerah') {
                                    setBahasaDaerah('');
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
                                <option value="Koding dan Kecerdasan Artifisial (KKA)">Koding dan Kecerdasan Artifisial (KKA)</option>
                              </select>
                            </div>

                            {/* Dropdown Bahasa Daerah (muncul kondisional) */}
                            {mataPelajaran === 'Bahasa Daerah' && (
                              <div className="form-group">
                                <label htmlFor="bahasaDaerah" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                  <FaBook className="text-purple-600" /> Pilih Bahasa Daerah <span className="text-red-500">*</span>
                                </label>
                                <select
                                  id="bahasaDaerah"
                                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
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
                              <label htmlFor="kelas" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaChalkboardTeacher className="text-purple-600" /> Kelas (Fase D) <span className="text-red-500">*</span>
                              </label>
                              <select
                                id="kelas"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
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
                            <div className="form-group md:col-span-2">
                              <label htmlFor="elemen" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaLightbulb className="text-purple-600" /> Elemen <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                id="elemen"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={elemen}
                                onChange={(e) => setElemen(e.target.value)}
                                placeholder="Contoh: Memahami konsep bilangan bulat dan operasinya"
                                required
                              />
                            </div>

                            {/* Dropdown Jumlah Pertemuan */}
                            <div className="form-group">
                              <label htmlFor="jumlahPertemuanJP" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaClock className="text-purple-600" /> Jumlah Pertemuan (JP) <span className="text-red-500">*</span>
                              </label>
                              <select
                                id="jumlahPertemuanJP"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={jumlahPertemuanJP}
                                onChange={(e) => setJumlahPertemuanJP(e.target.value)}
                                required
                              >
                                <option value="">Pilih Jumlah JP</option>
                                <option value="2 JP">2 JP</option>
                                <option value="3 JP">3 JP</option>
                                <option value="4 JP">4 JP</option>
                                <option value="5 JP">5 JP</option>
                                <option value="6 JP">6 JP</option>
                              </select>
                            </div>

                            {/* Dropdown Jumlah Tatap Muka (muncul kondisional) */}
                            {jumlahPertemuanJP && (
                              <div className="form-group">
                                <label htmlFor="jumlahTatapMuka" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                  <FaClock className="text-purple-600" /> Jumlah Tatap Muka <span className="text-red-500">*</span>
                                </label>
                                <select
                                  id="jumlahTatapMuka"
                                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                  value={jumlahTatapMuka}
                                  onChange={(e) => setJumlahTatapMuka(e.target.value)}
                                  required
                                  disabled={jumlahPertemuanJP === '5 JP'} // Disable if 5 JP is selected
                                >
                                  {tatapMukaOptions.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                  ))}
                                </select>
                                {totalDurasi > 0 && (
                                  <p className="text-sm text-gray-600 mt-2">Total Durasi: {totalDurasi} menit</p>
                                )}
                              </div>
                            )}
                          </div>
                        </fieldset>

                        <fieldset className="border-2 border-purple-200 p-6 rounded-xl">
                          <legend className="text-xl font-bold text-purple-700 px-2">Identifikasi</legend>
                          <div className="space-y-6 mt-4">
                            {/* Textarea Peserta Didik */}
                            <div className="form-group">
                              <label htmlFor="pesertaDidik" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaUsers className="text-purple-600" /> Peserta Didik <span className="text-red-500">*</span>
                              </label>
                              <textarea
                                id="pesertaDidik"
                                rows="4"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={pesertaDidik}
                                onChange={(e) => setPesertaDidik(e.target.value)}
                                placeholder="Jelaskan kesiapan belajar siswa, contoh: pengetahuan awal, minat, dan gaya belajar."
                                required
                              ></textarea>
                            </div>

                            {/* Textarea Materi Pelajaran */}
                            <div className="form-group">
                              <label htmlFor="materiPelajaran" className="block text-md font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaBook className="text-purple-600" /> Materi Pelajaran <span className="text-red-500">*</span>
                              </label>
                              <textarea
                                id="materiPelajaran"
                                rows="4"
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500 transition duration-200"
                                value={materiPelajaran}
                                onChange={(e) => setMateriPelajaran(e.target.value)}
                                placeholder="Deskripsikan analisis materi, contoh: jenis pengetahuan, relevansi, dan tingkat kesulitan."
                                required
                              ></textarea>
                            </div>

                            {/* Checkbox Dimensi Profil Lulusan */}
                            <div className="form-group">
                              <label className="block text-md font-medium text-gray-700 mb-3 flex items-center gap-2">
                                <FaGraduationCap className="text-purple-600" /> Dimensi Profil Lulusan <span className="text-red-500">*</span>
                              </label>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {dimensiProfilLulusanOptions.map((option) => (
                                  <div key={option} className="flex items-center bg-purple-50 p-3 rounded-lg">
                                    <input
                                      type="checkbox"
                                      id={option.replace(/\s/g, '')}
                                      name="dimensiProfilLulusan"
                                      value={option}
                                      checked={dimensiProfilLulusan.includes(option)}
                                      onChange={handleDimensiProfilLulusanChange}
                                      className="h-5 w-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                                    />
                                    <label htmlFor={option.replace(/\s/g, '')} className="ml-3 text-md text-gray-800">{option}</label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </fieldset>
                      </div>
                
                      {/* Tombol Aksi */}
                      <div className="mt-10 flex flex-col sm:flex-row gap-4">
                        <button
                          onClick={() => generateRppContent()}
                          className={`w-full sm:w-2/3 py-4 px-6 rounded-xl text-xl font-bold transition-all duration-300 flex items-center justify-center gap-3 transform hover:scale-105 ${isLoading ? 'bg-purple-500 animate-pulse cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl'}`}
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <span className="flex items-center justify-center">
                              <svg className="animate-spin -ml-1 mr-3 h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Membuat RPP... ({elapsedTime} detik)
                            </span>
                          ) : (
                            <>
                              <FaPlusCircle /> Buat RPP Otomatis
                            </>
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
                            setDimensiProfilLulusan([]);
                          }}
                          className="w-full sm:w-1/3 py-4 px-6 rounded-xl text-xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                        >
                          Bersihkan Form
                        </button>
                      </div>
                    </section>

                    {/* Preview Section */}
                    <section className="bg-white p-8 rounded-2xl shadow-xl">
                      <h2 className="text-3xl font-bold text-purple-800 mb-8 border-b-2 border-purple-200 pb-4">Preview RPP</h2>

                      {/* Tampilan Error */}
                      {error && <div className="bg-red-100 border-2 border-red-400 text-red-800 px-6 py-4 rounded-lg relative mb-6" role="alert">{error}</div>}

                      {/* Pesan jika RPP belum dihasilkan */}
                      {!rppGenerated ? (
                        <div className="text-center text-gray-500 py-20">
                          <p className="text-lg">Isi form di samping untuk membuat RPP Anda.</p>
                          <p className="mt-2">Hasil RPP akan muncul di sini.</p>
                        </div>
                      ) : (
                        <div className="prose max-w-none">
                          <h1 className="text-center text-4xl font-extrabold text-purple-900 mb-2">RENCANA PELAKSANAAN PEMBELELAJARAN (RPP)</h1>
                          <h2 className="text-center text-2xl font-bold text-purple-700 mb-8">Matic RPP Pendekatan Deep Learning</h2>
                          <hr className="my-8 border-purple-300" />

                          {/* A. IDENTIFIKASI (Table HTML) */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4 flex items-center gap-3"><FaInfoCircle className="text-purple-700" /> A. IDENTIFIKASI</h3>
                          <div className="overflow-x-auto mb-8">
                            <table className="min-w-full divide-y-2 divide-purple-200 border-2 border-purple-200"><tbody>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Sekolah</td>
                                  <td className="px-6 py-3">{sekolah}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Nama Guru</td>
                                  <td className="px-6 py-3">{namaGuru}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Mata Pelajaran</td>
                                  <td className="px-6 py-3">{mataPelajaran}{mataPelajaran === 'Bahasa Daerah' && bahasaDaerah ? ` (${bahasaDaerah})` : ''}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Kelas (Fase D)</td>
                                  <td className="px-6 py-3">{kelas}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Elemen</td>
                                  <td className="px-6 py-3">{elemen}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Jumlah Pertemuan</td>
                                  <td className="px-6 py-3">{jumlahPertemuanJP} ({jumlahTatapMuka} Tatap Muka)</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Total Durasi</td>
                                  <td className="px-6 py-3">{totalDurasi} menit</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Peserta Didik</td>
                                  <td className="px-6 py-3">{pesertaDidik}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Materi Pelajaran</td>
                                  <td className="px-6 py-3">{materiPelajaran}</td>
                                </tr>
                                <tr>
                                  <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Dimensi Profil Lulusan</td>
                                  <td className="px-6 py-3">{dimensiProfilLulusan.join(', ')}</td>
                                </tr>
                              </tbody></table>
                          </div>
                          <hr className="my-8 border-purple-300" />

                          {/* B. DESAIN PEMBELAJARAN (Table HTML) */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4 flex items-center gap-3"><FaPencilRuler className="text-purple-700" /> B. DESAIN PEMBELAJARAN</h3>
                          {desainPembelajaranAI ? (
                            <div className="overflow-x-auto mb-8">
                              <table className="min-w-full divide-y-2 divide-purple-200 border-2 border-purple-200"><tbody>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Capaian Pembelajaran</td>
                                    <td className="px-6 py-3">{desainPembelajaranAI.capaianPembelajaran}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Lintas Disiplin Ilmu</td>
                                    <td className="px-6 py-3">{desainPembelajaranAI.lintasDisiplinIlmu}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Tujuan Pembelajaran</td>
                                    <td className="px-6 py-3">
                                      <ul className="list-disc ml-6">
                                        {desainPembelajaranAI.tujuanPembelajaran.map((t, i) => <li key={i}>{t}</li>)}
                                      </ul>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Praktik Pedagogis</td>
                                    <td className="px-6 py-3">{desainPembelajaranAI.praktikPedagogis}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Kemitraan Pembelajaran</td>
                                    <td className="px-6 py-3">{desainPembelajaranAI.kemitraanPembelajaran}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Lingkungan Pembelajaran</td>
                                    <td className="px-6 py-3">{desainPembelajaranAI.lingkunganPembelajaran}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Pemanfaatan Digital</td>
                                    <td className="px-6 py-3">{desainPembelajaranAI.pemanfaatanDigital}</td>
                                  </tr>
                                </tbody></table>
                            </div>
                          ) : <p className="text-gray-500">Menunggu AI menghasilkan Desain Pembelajaran...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* C. PENGALAMAN BELAJAR (Table HTML - Dengan Penomoran) */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4 flex items-center gap-3"><FaBookOpen className="text-purple-700" /> C. PENGALAMAN BELAJAR</h3>
                          {pengalamanBelajarAI && pengalamanBelajarAI.length > 0 ? (
                            pengalamanBelajarAI.map((pengalaman, index) => (
                                <div key={index}>
                                    <h4 className="text-xl font-semibold mt-6 mb-3">Pertemuan {index + 1}</h4>
                                    <div className="overflow-x-auto mb-8">
                                        <table className="min-w-full divide-y-2 divide-purple-200 border-2 border-purple-200"><thead className="bg-purple-100">
                                            <tr className="bg-purple-100">
                                                <th className="px-6 py-3 text-left text-md font-semibold text-purple-800 w-1/4 border-r-2 border-purple-200">Fase</th>
                                                <th className="px-6 py-3 text-left text-md font-semibold text-purple-800 w-3/4">Deskripsi</th>
                                            </tr>
                                            </thead><tbody>
                                            <tr>
                                                <td className="px-6 py-3 font-semibold text-gray-700 border-r-2 border-purple-200 align-top bg-purple-50">AWAL<br/>({pengalaman.awal.alokasi})</td>
                                                <td className="px-6 py-3">{pengalaman.awal.deskripsi}</td>
                                            </tr>
                                            <tr>
                                                <td className="px-6 py-3 font-semibold text-gray-700 w-1/4 border-r-2 border-purple-200 align-top bg-purple-50">INTI<br/>({pengalaman.inti.alokasi})</td>
                                                <td className="px-6 py-3">
                                                <ol className="list-decimal ml-6 list-strong space-y-2"> {/* Menggunakan ordered list */}
                                                    <li><strong>Memahami ({pengalaman.inti.memahami.prinsip.join(', ')}):</strong> {pengalaman.inti.memahami.deskripsi}</li>
                                                    <li><strong>Mengaplikasi ({pengalaman.inti.mengaplikasi.prinsip.join(', ')}):</strong> {pengalaman.inti.mengaplikasi.deskripsi}</li>
                                                    <li><strong>Merefleksi ({pengalaman.inti.merefleksi.prinsip.join(', ')}):</strong> {pengalaman.inti.merefleksi.deskripsi}</li>
                                                </ol>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="px-6 py-3 font-semibold text-gray-700 w-1/4 border-r-2 border-purple-200 align-top bg-purple-50">PENUTUP<br/>({pengalaman.penutup.alokasi})</td>
                                                <td className="px-6 py-3">{pengalaman.penutup.deskripsi}</td>
                                            </tr>
                                            </tbody></table>
                                    </div>
                                </div>
                            ))) : <p className="text-gray-500">Menunggu AI menghasilkan Pengalaman Belajar...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* D. ASESMEN PEMBELAJARAN (Table HTML) */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4 flex items-center gap-3"><FaClipboardCheck className="text-purple-700" /> D. ASESMEN PEMBELAJARAN</h3>
                          {asesmenPembelajaranAI ? (
                            <div className="overflow-x-auto mb-8">
                              <table className="min-w-full divide-y-2 divide-purple-200 border-2 border-purple-200"><tbody>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Asesmen Awal</td>
                                    <td className="px-6 py-3">{asesmenPembelajaranAI.asesmenAwal}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Asesmen Proses</td>
                                    <td className="px-6 py-3">{asesmenPembelajaranAI.asesmenProses}</td>
                                  </tr>
                                  <tr>
                                    <td className="px-6 py-3 font-semibold text-gray-700 w-1/3 border-r-2 border-purple-200 bg-purple-50">Asesmen Akhir</td>
                                    <td className="px-6 py-3">{asesmenPembelajaranAI.asesmenAkhir}</td>
                                  </tr>
                                </tbody></table>
                            </div>
                          ) : <p className="text-gray-500">Menunggu AI menghasilkan Asesmen Pembelajaran...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* RUBRIK PENILAIAN */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4 flex items-center gap-3"><FaFileAlt className="text-purple-700" /> E. RUBRIK PENILAIAN</h3>
                          {rubrikPenilaianAI ? (
                            Object.entries(rubrikPenilaianAI).map(([aspek, data]) => (
                              <div key={aspek} className="mb-8">
                                <h4 className="text-xl font-bold text-purple-800 mb-4">{aspek.charAt(0).toUpperCase() + aspek.slice(1)}</h4>
                                {data.rubrik && data.rubrik.length > 0 ? (
                                  <>
                                    {data.rubrik.map((rubrik, index) => (
                                      <div key={index} className="mb-6 p-4 border-2 border-purple-200 rounded-xl bg-gray-50">
                                        <p className="font-semibold text-lg mb-3 text-purple-900">Indikator {index + 1}: {rubrik.indikator}</p>
                                        <table className="min-w-full divide-y-2 divide-purple-200 border-2 border-purple-200">
                                          <thead className="bg-purple-100">
                                            <tr>
                                              <th scope="col" className="px-6 py-3 text-left text-md font-semibold text-purple-800 uppercase tracking-wider w-1/6">Skor</th>
                                              <th scope="col" className="px-6 py-3 text-left text-md font-semibold text-purple-800 uppercase tracking-wider w-5/6">Deskripsi</th>
                                            </tr>
                                          </thead>
                                          <tbody className="bg-white divide-y-2 divide-purple-200">
                                            {rubrik.kriteria.map((k, kIndex) => (
                                              <tr key={kIndex}>
                                                <td className="px-6 py-3 whitespace-nowrap text-md text-gray-900 font-bold">{k.skor}</td>
                                                <td className="px-6 py-3 text-md text-gray-900">{k.deskripsi}</td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    ))}
                                    {data.rumusPenilaian && (
                                      <div className="mt-6 p-4 border-2 border-purple-200 rounded-xl bg-purple-50">
                                        <p className="font-semibold text-purple-800">Rumus Penilaian:</p>
                                        <p className="text-gray-700 mt-1">{data.rumusPenilaian}</p>
                                      </div>
                                    )}
                                  </>
                                ) : <p className="text-gray-500">Data rubrik untuk aspek {aspek} tidak tersedia.</p>}
                              </div>
                            ))
                          ) : (
                            <p className="text-gray-500">Menunggu AI menghasilkan Rubrik Penilaian...</p>
                          )}
                          <hr className="my-8 border-purple-300" />

                          {/* LKPD */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4 flex items-center gap-3"><FaGraduationCap className="text-purple-700" /> F. LEMBAR KERJA PESERTA DIDIK (LKPD)</h3>
                          {lkpdAI ? (
                            <>
                              <h4 className="text-xl font-semibold mt-6 text-purple-900">Tujuan LKPD:</h4>
                              <p className="mb-4">{lkpdAI.tujuan}</p>
                              {lkpdAI.kegiatan && lkpdAI.kegiatan.map((kegiatan, index) => (
                                <div key={index} className="mb-6 p-6 border-2 border-purple-200 rounded-xl bg-gray-50">
                                  <h5 className="font-semibold text-xl mb-3 text-purple-900">Kegiatan {index + 1}: {kegiatan.judul} ({kegiatan.jenis})</h5>
                                  <p className="mb-3"><strong>Cerita:</strong> {kegiatan.cerita}</p>
                                  <p className="mb-3"><strong>Tantangan:</strong> {kegiatan.tantangan}</p>
                                  <p className="font-semibold text-purple-900">Langkah-langkah:</p>
                                  <ol className="list-decimal ml-6 mb-3 space-y-1">
                                    {kegiatan.langkah.map((langkah, lIndex) => (
                                      <li key={lIndex}>{langkah}</li>
                                    ))}
                                  </ol>
                                  <p className="font-semibold text-purple-900">Pertanyaan Reflektif:</p>
                                  <ul className="list-disc ml-6 space-y-1">
                                    {kegiatan.pertanyaanReflektif.map((pertanyaan, pIndex) => (
                                      <li key={pIndex}>{pertanyaan}</li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </>
                          ) : <p className="text-gray-500">Menunggu AI menghasilkan LKPD...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* MATERI PEMBELAJARAN */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4">G. MATERI PEMBELAJARAN</h3>
                          {materiPembelajaranAI ? renderMarkdown(materiPembelajaranAI) : <p className="text-gray-500">Menunggu AI menghasilkan Materi Pembelajaran...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* GLOSARIUM */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4">H. GLOSARIUM</h3>
                          {glosariumAI && glosariumAI.length > 0 ? (
                            <ul className="list-disc ml-6 space-y-2">
                              {glosariumAI.map((item, index) => (
                                <li key={index}><strong>{item.istilah}:</strong> {item.definisi}</li>
                              ))}
                            </ul>
                          ) : <p className="text-gray-500">Menunggu AI menghasilkan Glosarium...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* DAFTAR PUSTAKA */}
                          <h3 className="text-2xl font-bold text-purple-800 mb-4">I. DAFTAR PUSTAKA</h3>
                          {daftarPustakaAI ? renderMarkdown(daftarPustakaAI) : <p className="text-gray-500">Menunggu AI menghasilkan Daftar Pustaka...</p>}
                          <hr className="my-8 border-purple-300" />

                          {/* Tombol Download RPP */}
                          <button
                            onClick={downloadRppDoc}
                            className={`w-full mt-10 py-4 px-6 rounded-xl text-xl font-bold transition-all duration-300 flex items-center justify-center gap-3 transform hover:scale-105
                        ${!rppGenerated ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-green-500 to-teal-500 text-white hover:from-green-600 hover:to-teal-600 shadow-lg hover:shadow-xl'}`}
                            disabled={!rppGenerated}
                          >
                            <FaFileAlt /> Download RPP (.doc)
                          </button>
                        </div>
                      )}
                    </section>
                </div>
              )}
            </main>

            {/* Tombol Chatbot */}
            <button
              onClick={() => {
                setIsChatbotOpen(!isChatbotOpen);
                resetSleepTimeout(); // Reset timer on click
              }}
              className="fixed bottom-6 left-6 bg-purple-700 text-white p-5 rounded-full shadow-2xl hover:bg-purple-800 focus:outline-none focus:ring-4 focus:ring-purple-400 focus:ring-opacity-50 flex items-center justify-center gap-3 transition-all duration-300 transform hover:scale-110"
              aria-label="Buka Asisten AI"
            >
              <FaRobot className={`h-8 w-8 transition-all duration-500 
                ${robotState === 'thinking' ? 'animate-pulse' : ''}
                ${robotState === 'sleeping' ? 'opacity-70 -rotate-12' : ''}
              `} />
              {!isChatbotOpen && showHelpText && (
                <span className="text-white text-md font-semibold animate-fade-in-out">
                  Butuh bantuan?
                </span>
              )}
            </button>

            {/* Komponen Chatbot */}
            {isChatbotOpen && (
              <Chatbot
                onNewCpSubmit={handleNewCpSubmit}
                rppData={{
                  mataPelajaran,
                  kelas,
                  elemen,
                  jumlahPertemuanJP,
                  jumlahTatapMuka,
                  pesertaDidik,
                  materiPelajaran,
                  dimensiProfilLulusan
                }}
                onClose={() => setIsChatbotOpen(false)} // Pass the onClose prop
              />
            )}

            {/* Footer Aplikasi */}
            <footer className="bg-purple-900 text-white py-6 mt-12 rounded-t-2xl">
              <p className="text-center text-md">Created By: Ririyami, S.Kom (Guru SMP Negeri 7 Bondowoso)</p>
              <p className="text-center text-sm mt-2 opacity-80">Untuk perawatan server dan token API aplikasi ini diharap dukungan ke OVO: 082330108384</p>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}