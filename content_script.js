// --- 1. 툴팁(설명 상자) 만들기 [v9.0 하늘색 테두리] ---
let tooltip = document.createElement('div');
tooltip.id = 'cognify-tooltip';
tooltip.style.position = 'absolute';
tooltip.style.display = 'none'; 
tooltip.style.padding = '12px';
tooltip.style.backgroundColor = 'white'; // 흰색 배경
tooltip.style.border = '2px solid #87CEEB'; // [v9.0] 하늘색 테두리 (유지)
tooltip.style.borderRadius = '8px';
tooltip.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'; // [v9.0] 네온 제거, 기본 그림자
tooltip.style.zIndex = '99999'; 
tooltip.style.fontFamily = 'sans-serif';
tooltip.style.fontSize = '15px';
tooltip.style.color = 'black';
tooltip.style.maxWidth = '280px';
tooltip.style.lineHeight = '1.6';
tooltip.style.display = 'flex';
tooltip.style.alignItems = 'center';
document.body.appendChild(tooltip);

// --- 2. 아이콘 (SVG) ---
const speakerIconSVG = `
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" 
    fill="none" stroke="#555" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" 
    style="cursor: pointer; min-width: 18px; margin-left: 10px;">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
  </svg>
`;
const loadingIconSVG = `
  <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" 
    style="min-width: 18px; margin-left: 10px;" fill="#555">
    <path d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,19a8,8,0,1,1,8-8A8,8,0,0,1,12,20Z" opacity=".25"/>
    <path d="M10.72,19.9a8,8,0,0,1-6.5-9.79A7.77,7.77,0,0,1,10.4,4.21a1,1,0,0,1,.25,1.41A1,1,0,0,1,9.21,6,5.82,5.82,0,0,0,5.59,13.52a5.88,5.88,0,0,0,7.9,4.8A1,1,0,0,1,15,19.25a1,1,0,0,1,.25.8A8,8,0,0,1,10.72,19.9Z">
      <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.75s" repeatCount="indefinite"/>
    </path>
  </svg>
`;

// --- 3. AI 오디오 재생 함수 (v3.0) ---
let currentAudio = null;
function playAudio(base64Data) {
  if (currentAudio) {
    currentAudio.pause();
  }
  const audioBlob = base64ToArrayBuffer(base64Data);
  const pcm16 = new Int16Array(audioBlob);
  const wavBlob = pcmToWav(pcm16, 24000); // Gemini TTS는 24000Hz
  const audioUrl = URL.createObjectURL(wavBlob);
  currentAudio = new Audio(audioUrl);
  currentAudio.play();
}
function base64ToArrayBuffer(base64) {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}
function pcmToWav(pcm, sampleRate) {
  const numSamples = pcm.length;
  const numChannels = 1;
  const bytesPerSample = 2; // 16-bit
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const buffer = new ArrayBuffer(44 + numSamples * bytesPerSample);
  const view = new DataView(buffer);
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + numSamples * bytesPerSample, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  view.setUint32(12, 0x666D7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, numSamples * bytesPerSample, true);
  for (let i = 0; i < numSamples; i++) {
    view.setInt16(44 + i * 2, pcm[i], true);
  }
  return new Blob([view], { type: 'audio/wav' });
}

// 언어 코드 매핑
const langMap = {
  "Korean": "ko-KR",
  "English": "en-US",
  "Japanese": "ja-JP",
  "Spanish": "es-ES",
  "Chinese": "zh-CN"
};

// --- 4. 사용자 더블클릭 이벤트 처리 ---
document.addEventListener('dblclick', (event) => {
  let selectedWord = window.getSelection().toString().trim();

  if (selectedWord.length > 1) {
    tooltip.innerHTML = `AI가 생각 중... ${loadingIconSVG}`;
    tooltip.style.left = `${event.pageX + 5}px`; 
    tooltip.style.top = `${event.pageY + 5}px`; 
    tooltip.style.display = 'flex'; 
    
    // [v4.0] 4가지 설정 모두 가져오기 (voiceChoice 포함)
    chrome.storage.sync.get(['userAgeLevel', 'targetLang', 'ttsEnabled', 'voiceChoice'], (result) => {
      let ageLevel = result.userAgeLevel || '10대';
      let targetLang = result.targetLang || 'Korean';
      let ttsEnabled = result.ttsEnabled || false;
      let voiceChoice = result.voiceChoice || 'Zephyr'; // [v5.0] 기본값 여성(Zephyr)으로 변경
      
      // 6. [텍스트 요청]
      chrome.runtime.sendMessage(
        { 
          type: "defineWord",
          word: selectedWord, 
          ageLevel: ageLevel,
          targetLang: targetLang
        }, 
        (response) => {
          if (response && response.success) {
            const definition = response.definition;
            tooltip.innerHTML = `<span style="flex-grow: 1;">${definition}</span>`;
            
            if (ttsEnabled) {
              tooltip.innerHTML += `<span id="cognify-speaker-btn">${speakerIconSVG}</span>`;
              
              // 9. [v4.0] 스피커 아이콘 클릭 이벤트
              document.getElementById('cognify-speaker-btn').addEventListener('click', (e) => {
                e.stopPropagation(); 
                const speakerBtn = document.getElementById('cognify-speaker-btn');
                speakerBtn.innerHTML = loadingIconSVG;
                
                const langCode = langMap[targetLang] || 'ko-KR';
                
                // 10. [음성 요청] (voiceChoice 값 포함)
                chrome.runtime.sendMessage(
                  { 
                    type: "getSpeech", 
                    text: definition, 
                    langCode: langCode, 
                    voiceChoice: voiceChoice // 저장된 목소리 설정 전달
                  },
                  (speechResponse) => {
                    if (speechResponse && speechResponse.success) {
                      playAudio(speechResponse.audioData); // AI 음성 재생
                    } else {
                      console.error("음성 생성 실패:", speechResponse.error);
                    }
                    speakerBtn.innerHTML = speakerIconSVG;
                  }
                );
              });
            }
          } else if (response) {
            tooltip.textContent = `오류: ${response.error}`;
          } else {
            tooltip.textContent = "오류: AI 응답을 받지 못했습니다. API 키를 확인하세요.";
          }
          tooltip.style.left = `${event.pageX + 5}px`; 
          tooltip.style.top = `${event.pageY + 5}px`; 
        }
      );
    });
  }
});

// --- 5. 툴팁 숨기기 ---
document.addEventListener('click', (event) => {
  if (currentAudio) {
    currentAudio.pause();
  }
  if (!tooltip.contains(event.target) && tooltip.style.display === 'flex') {
    tooltip.style.display = 'none';
  }
});