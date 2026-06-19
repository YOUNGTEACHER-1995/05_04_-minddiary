import { useState, useEffect } from 'react';
import './App.css';

const EMOTIONS = [
  "😀", "😂", "🥰", "😎", "🥳", 
  "🙂", "🤔", "😐", "🥱", "😴",
  "😔", "😥", "😭", "😱", "🤯",
  "😠", "🤬", "🤢", "🤧", "😷"
];

const EMOTION_LABELS = {
  "😀": "기쁨", "😂": "즐거움", "🥰": "사랑스러움", "😎": "자신만만", "🥳": "축하",
  "🙂": "평온", "🤔": "고민", "😐": "무관심", "🥱": "지루함", "😴": "졸림",
  "😔": "슬픔", "😥": "걱정", "😭": "눈물", "😱": "놀람", "🤯": "복잡함",
  "😠": "화남", "🤬": "분노", "🤢": "불쾌함", "🤧": "아픔", "😷": "아픔"
};

function App() {
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [emotion, setEmotion] = useState('');
  const [diaryContent, setDiaryContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!studentId || !studentName || !emotion || !diaryContent) {
      alert("모든 항목을 입력하고 감정을 선택해주세요!");
      return;
    }

    setIsLoading(true);
    setShowModal(true);

    const scriptUrl = import.meta.env.VITE_GAS_URL;
    
    if (!scriptUrl || scriptUrl.includes("YOUR_SCRIPT_ID")) {
      setIsLoading(false);
      setFeedback("개발용 테스트 화면입니다. (백엔드 연동을 위해 VITE_GAS_URL 환경변수를 설정해주세요.) 선생님은 항상 널 응원한단다! 😊");
      return;
    }

    try {
      const response = await fetch(scriptUrl, {
        method: "POST",
        // GAS CORS 우회를 위해 text/plain 사용
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          studentId,
          studentName,
          emotion: EMOTION_LABELS[emotion] + " " + emotion,
          diaryContent
        }),
      });

      const data = await response.json();
      setIsLoading(false);
      
      if (data.success) {
        setFeedback(data.feedback);
      } else {
        setFeedback("앗, 선생님이 지금 다른 업무 중이신가 봐요. 조금 뒤에 다시 시도해주세요. (" + data.error + ")");
      }
    } catch (error) {
      setIsLoading(false);
      setFeedback("앗, 일기장 전송에 문제가 생겼어요. 잠시 후 다시 시도해주세요.");
      console.error(error);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEmotion('');
    setDiaryContent('');
  };

  return (
    <div className="app-container">
      <h1 className="title">내 마음 일기장 📖</h1>
      
      <form onSubmit={handleSubmit}>
        <div className="input-row">
          <div className="form-group" style={{ flex: 1 }}>
            <label>출석 번호</label>
            <select 
              className="input-field" 
              value={studentId} 
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">번호 선택</option>
              {[...Array(30)].map((_, i) => (
                <option key={i+1} value={i+1}>{i+1}번</option>
              ))}
            </select>
          </div>
          
          <div className="form-group" style={{ flex: 2 }}>
            <label>이름</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="이름을 입력하세요"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label>오늘 나의 감정은?</label>
          <div className="emotion-grid">
            {EMOTIONS.map((emo, idx) => (
              <button
                key={idx}
                type="button"
                className={`emotion-btn ${emotion === emo ? 'selected' : ''}`}
                onClick={() => setEmotion(emo)}
                title={EMOTION_LABELS[emo]}
              >
                {emo}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>마음 일기장</label>
          <textarea 
            className="input-field textarea-field" 
            placeholder="오늘 하루 어떤 일이 있었나요? 어떤 기분이 들었나요?"
            value={diaryContent}
            onChange={(e) => setDiaryContent(e.target.value)}
          ></textarea>
        </div>

        <button type="submit" className="submit-btn" disabled={isLoading}>
          {isLoading ? '선생님께 보내는 중...' : '선생님께 일기 보내기 ✨'}
        </button>
      </form>

      {/* 피드백 팝업 (모달) */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            {isLoading ? (
              <>
                <div className="loading-spinner"></div>
                <p>선생님이 일기를 꼼꼼히 읽고 계셔요... 💌</p>
              </>
            ) : (
              <>
                <div className="modal-icon">💌</div>
                <TypingEffect text={feedback} />
                <button className="close-btn" onClick={closeModal}>마음 일기장 덮기</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// 타이핑 애니메이션 컴포넌트
function TypingEffect({ text }) {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    let i = 0;
    setDisplayedText('');
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayedText((prev) => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, 50); // 타이핑 속도 50ms
    
    return () => clearInterval(timer);
  }, [text]);

  return <div className="typing-text">{displayedText}</div>;
}

export default App;
