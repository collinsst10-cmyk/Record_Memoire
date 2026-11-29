# 경비 계획 표 개선

- 담당: ChatGPT
- 기준: 3093965d813a3e08bfbef149cf26b72fd1c2508d
- 브랜치: chatgpt/budget-table
- 기존 작업: Claude 예산관리 및 항공사·숙소 유형 구현
- 변경: budget.js, budget.css, index.html. 기존 합계를 재사용하고 단일 금액 열과 항공권 여정 구분을 추가했다.
- 데이터: 예상·실제 결제 금액과 부분 결제 내역을 보존한다. flightType은 옵션 필드이며 기존 범용 여행 저장 형식을 그대로 사용한다.
- 운영 로그인 후 검증: 준호 담당.
- 서버 재배포: 불필요.
