// [주의!] YOUR_API_KEY_HERE 부분에 여러분의 API 키가 있어야 합니다.
const API_KEY = "AIzaSyBruORMOZ_2Zwz1xAGipjMOpWNQE6iIMZ4"; 
const TEXT_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${API_KEY}`;
const TTS_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${API_KEY}`;

// 1. 크롬 확장 프로그램 메시지 리스너
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "defineWord") {
    // --- 텍스트 정의 요청 ---
    const prompt = `
      "${request.word}"(이)라는 단어/용어를 
      "${request.ageLevel}" 수준의 사용자가 이해할 수 있도록 
      반드시 "${request.targetLang}"(으)로 한 문장으로 쉽게 설명해 줘.
      설명 외에 다른 말은 절대 덧붙이지 마.
    `;
    callGeminiTextAPI(prompt, sendResponse);
    return true; // 비동기 응답

  } else if (request.type === "getSpeech") {
    // --- [v4.0] 음성 파일 생성 요청 ---
    const ttsText = request.text;
    const langCode = request.langCode;
    const voiceName = request.voiceChoice || "Zephyr"; // [v5.0] 기본값 여성(Zephyr)으로
    
    callGeminiTtsAPI(ttsText, langCode, voiceName, sendResponse);
    return true; // 비동기 응답
  }
});

// --- 텍스트(정의)용 AI API 호출 함수 ---
async function callGeminiTextAPI(prompt, sendResponse) {
  try {
    const response = await fetch(TEXT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
        ]
      })
    });
    if (!response.ok) throw new Error(`텍스트 API 실패: ${response.statusText}`);
    const data = await response.json();
    if (data.candidates && data.candidates[0].content) {
      const definition = data.candidates[0].content.parts[0].text.trim();
      sendResponse({ success: true, definition: definition });
    } else {
      sendResponse({ success: false, error: data.promptFeedback?.blockReason || "AI가 응답을 생성하지 못했습니다." });
    }
  } catch (error) {
    console.error("Gemini 텍스트 API 오류:", error);
    sendResponse({ success: false, error: error.message });
  }
}

// --- [v4.0] 음성(TTS)용 AI API 호출 함수 (voiceName을 파라미터로 받음) ---
async function callGeminiTtsAPI(textToSpeak, langCode, voiceName, sendResponse) {
  try {
    const response = await fetch(TTS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: `Say in ${langCode}: ${textToSpeak}` }] // 언어 지정
        }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName } // [v4.0] 사용자가 선택한 목소리 적용
            }
          }
        },
        model: "gemini-2.5-flash-preview-tts"
      })
    });
    
    if (!response.ok) throw new Error(`TTS API 실패: ${response.statusText}`);
    const data = await response.json();

    const part = data?.candidates?.[0]?.content?.parts?.[0];
    const audioData = part?.inlineData?.data;
    const mimeType = part?.inlineData?.mimeType;

    if (audioData && mimeType && mimeType.startsWith("audio/")) {
      sendResponse({ success: true, audioData: audioData });
    } else {
      sendResponse({ success: false, error: "오디오 데이터를 받지 못했습니다." });
    }
  } catch (error) {
    console.error("Gemini TTS API 오류:", error);
    sendResponse({ success: false, error: error.message });
  }
}