// 1. 모든 설정 요소를 가져옵니다.
const saveButton = document.getElementById('save-button');
const ageSelect = document.getElementById('age-select');
const langSelect = document.getElementById('lang-select');
const voiceSelect = document.getElementById('voice-select'); // [v4.0] 목소리 선택
const ttsEnable = document.getElementById('tts-enable');
const status = document.getElementById('status');

// 2. '저장' 버튼 클릭 이벤트
saveButton.addEventListener('click', () => {
  const selectedAge = ageSelect.value;
  const targetLang = langSelect.value;
  const voiceChoice = voiceSelect.value; // [v4.0] 선택된 목소리
  const isTtsEnabled = ttsEnable.checked;

  // 3. 4가지 값을 크롬 저장소에 저장합니다.
  chrome.storage.sync.set({ 
    userAgeLevel: selectedAge,
    targetLang: targetLang,
    voiceChoice: voiceChoice, // [v4.0] 목소리 저장
    ttsEnabled: isTtsEnabled
  }, () => {
    // 4. 저장이 완료되면 사용자에게 메시지를 보여줍니다.
    status.textContent = '설정이 저장되었습니다!';
    setTimeout(() => {
      status.textContent = '';
    }, 700);
  });
});

// 5. 팝업이 열릴 때, 이전에 저장된 값을 모두 불러와서 표시합니다.
document.addEventListener('DOMContentLoaded', () => {
  // [v4.0] voiceChoice 추가
  chrome.storage.sync.get(['userAgeLevel', 'targetLang', 'voiceChoice', 'ttsEnabled'], (result) => {
    
    if (result.userAgeLevel) {
      ageSelect.value = result.userAgeLevel;
    }
    if (result.targetLang) {
      langSelect.value = result.targetLang;
    }
    // [v4.0] 저장된 목소리 설정 불러오기
    if (result.voiceChoice) {
      voiceSelect.value = result.voiceChoice;
    }
    if (result.ttsEnabled) {
      ttsEnable.checked = true;
    }
  });
});