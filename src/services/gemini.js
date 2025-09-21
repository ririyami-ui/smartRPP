// src/services/gemini.js

export function callGeminiAPI(prompt, schema = null) {
  const GEMINI_API_KEY = localStorage.getItem('gemini_api_key');

  if (!GEMINI_API_KEY) {
    throw new Error("Gemini API Key tidak ditemukan. Silakan masukkan API Key Anda di halaman pengaturan. Anda bisa mendapatkan API Key di: https://aistudio.google.com/apikey");
  }

  let chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
  const payload = { contents: chatHistory };

  if (schema) {
    payload.generationConfig = {
      responseMimeType: "application/json",
      responseSchema: schema,
    };
  }

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${GEMINI_API_KEY}`;

  let retries = 0;
  const maxRetries = 5;
  const baseDelay = 1000; // 1 detik

  return new Promise(async (resolve, reject) => {
    while (retries < maxRetries) {
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(`HTTP error! status: ${response.status} - ${errorData.error?.message || response.statusText}`);
        }

        const result = await response.json();

        if (result.candidates && result.candidates.length > 0 &&
            result.candidates[0].content && result.candidates[0].content.parts &&
            result.candidates[0].content.parts.length > 0) {
          const text = result.candidates[0].content.parts[0].text;
          if (schema) {
            resolve(JSON.parse(text)); // Parse JSON jika ada skema
          } else {
            resolve(text); // Kembalikan teks biasa jika tidak ada skema
          }
          return;
        } else {
          throw new Error("Struktur respons API tidak valid.");
        }
      } catch (e) {
        console.error(`Percobaan ${retries + 1} gagal:`, e);
        retries++;
        if (retries < maxRetries) {
          const delay = baseDelay * Math.pow(2, retries - 1);
          await new Promise(res => setTimeout(res, delay)); // Tunggu sebelum mencoba lagi
        } else {
          reject(e); // Lempar error setelah percobaan maksimum
          return;
        }
      }
    }
  });
}
