// backend/code.gs

function doPost(e) {
  try {
    // 1. 클라이언트에서 보낸 데이터 파싱
    // Vercel(프론트엔드)에서 fetch POST로 보낸 JSON Body를 파싱합니다.
    const requestData = JSON.parse(e.postData.contents);
    const { studentId, studentName, emotion, diaryContent } = requestData;

    // 2. 환경변수(스크립트 속성)에서 Gemini API 키 가져오기
    const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    if (!apiKey) {
      throw new Error("서버 환경변수에 GEMINI_API_KEY가 설정되지 않았습니다.");
    }

    // 3. Gemini 2.5 Flash API 호출 설정
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    // AI 프롬프트 작성
    const prompt = `
당신은 학생들을 진심으로 사랑하고 아끼는 따뜻한 학교 선생님입니다.
다음은 학생이 오늘 작성한 마음 일기입니다.
- 학생 번호: ${studentId}
- 이름: ${studentName}
- 오늘 선택한 감정: ${emotion}
- 일기 내용: ${diaryContent}

이 일기를 바탕으로 다음 5가지 항목을 JSON 형식으로 정확히 분석하여 응답해 주세요. JSON 외의 마크다운이나 추가 텍스트는 절대 포함하지 마세요.

{
  "studentFeedback": "(학생에게 보여줄 따뜻하고 공감하는 선생님의 편지. 약 3~4문장 정도. 학생이 힘을 얻을 수 있도록 다정하게 작성해주세요. 이름(${studentName})을 불러주세요.)",
  "emotionKeywords": "(교사용 분석: 일기에서 파악된 주요 감정 키워드 3~4가지. 쉼표로 구분된 문자열. 예: 불안, 기대, 피곤)",
  "emotionPatterns": "(교사용 분석: 학생의 현재 감정 상태와 패턴 요약. 1문장)",
  "potentialIssues": "(교사용 분석: 일기 내용 중 우려되거나 주의 깊게 살펴볼 잠재적 문제점. 없으면 '특이사항 없음'으로 기재)",
  "teacherSuggestions": "(교사용 분석: 담당 교사가 이 학생을 위해 해줄 수 있는 구체적인 지도 조언 또는 제안. 1~2문장)"
}`;

    const payload = {
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7
      }
    };

    const options = {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    // API 호출 및 결과 파싱
    const response = UrlFetchApp.fetch(geminiUrl, options);
    const resultJson = JSON.parse(response.getContentText());
    
    if (resultJson.error) {
       throw new Error("Gemini API 호출 에러: " + resultJson.error.message);
    }

    const aiResponseText = resultJson.candidates[0].content.parts[0].text;
    const aiData = JSON.parse(aiResponseText);

    // 4. 구글 스프레드시트에 데이터 저장
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(studentId);
    
    // 해당 번호의 시트가 없다면 새로 생성하고 헤더를 추가
    if (!sheet) {
      sheet = ss.insertSheet(studentId);
      sheet.appendRow([
        "일시", "이름", "선택한 감정", "일기 내용", 
        "AI 피드백 (학생에게 전송됨)", "주요 감정 키워드", "감정 패턴", "잠재적 문제", "교사 제안"
      ]);
      // 헤더 스타일링
      sheet.getRange("A1:I1").setFontWeight("bold").setBackground("#f3f3f3");
      sheet.setFrozenRows(1);
      // 열 너비 조정
      sheet.setColumnWidth(4, 300); // 일기 내용
      sheet.setColumnWidth(5, 300); // AI 피드백
    }

    // 새 데이터 행 추가
    const timestamp = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm:ss");
    sheet.appendRow([
      timestamp,
      studentName,
      emotion,
      diaryContent,
      aiData.studentFeedback,
      aiData.emotionKeywords,
      aiData.emotionPatterns,
      aiData.potentialIssues,
      aiData.teacherSuggestions
    ]);

    // 5. 프론트엔드(React)로 성공 응답(학생용 피드백) 반환
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      feedback: aiData.studentFeedback
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    // 에러 발생 시 프론트엔드로 에러 메시지 반환
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.message
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// 브라우저의 CORS Preflight(OPTIONS) 요청을 허용하기 위한 처리
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}
