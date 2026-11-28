
# Record Mémoire 자동 배포

## 최초 연결

1. 서버 소유 Google 계정으로 [Apps Script 사용자 설정](https://script.google.com/home/usersettings)에서 Google Apps Script API를 사용 설정합니다.
2. 신뢰하는 개인 PC에서 Node.js 22를 사용해 `npm install -g @google/clasp@3.4.1` 및 `clasp login`을 실행하고 같은 Google 계정으로 승인합니다.
3. [GitHub Actions Secrets 설정](https://github.com/collinsst10-cmyk/Record_Memoire/settings/secrets/actions)에서 **New repository secret**을 눌러 `CLASP_CREDENTIALS`에 홈 폴더의 `.clasprc.json` 전체를 등록합니다. 채팅·커밋에 파일 내용을 올리지 않습니다.
4. 같은 설정의 **Variables** 탭에서 다음 값을 등록합니다.

| 이름 | 값 |
| --- | --- |
| APPS_SCRIPT_ID | `1i6RcqhyVzXJZG_vLi5APoxeoZjsOO6gTq97huyGBDeZmhX8akXPYiOkZ` |
| APPS_SCRIPT_DEPLOYMENT_ID | `AKfycbwGkVg-1v1Wt4n1c7-FLnh74YF_rk-swJL2K7XCX5WaPTOUESE6oPX3VFcDTyUyUgtd` |

5. [GitHub Pages 설정](https://github.com/collinsst10-cmyk/Record_Memoire/settings/pages)에서 **Source → GitHub Actions**로 전환합니다.

## 첫 배포와 이후 배포

[Actions](https://github.com/collinsst10-cmyk/Record_Memoire/actions)에서 **Deploy Record Mémoire → Run workflow**를 선택합니다. 브랜치는 main을 유지하고 첫 대문 사진 배포의 ref에는 `cb980af2c301391a7c9bcab558871c7dc864070d`를 넣습니다. 성공 후 대문 사진 브랜치를 main에 병합해 후속 배포에서도 기능을 유지합니다. 이후 main에서 화면이나 Apps Script 파일이 변경되면 자동 실행합니다.

워크플로는 운영 Apps Script를 임시 폴더로 받아 기존 CONFIG와 매니페스트를 보존합니다. 새 버전을 기존 배포 ID에 연결한 후 운영 URL의 커밋 SHA 응답까지 확인해야 Pages 배포가 시작됩니다.

## 실패 및 롤백

- 서버 검증이 실패하면 이전 Apps Script 버전으로 복귀를 시도하고 Pages 작업을 건너뜁니다.
- Pages 작업이 실패하면 서버가 여전히 이번 실행의 버전인지 확인한 후 이전 서버 버전으로 복귀를 시도합니다. 실행이 취소되거나 자동 복귀 검증이 실패하면 수동 롤백을 실행합니다.
- 수동 롤백은 main의 워크플로를 실행하면서 `ref`에 직전 정상 사이트의 커밋 SHA, `rollback_version`에 그 사이트와 짝을 이루는 기존 Apps Script 버전 번호를 입력합니다. 이전 배포의 실행 요약에서 버전 번호를 확인할 수 있습니다.
- 직접 배포와 자동 배포를 동시에 실행하지 마세요. 수동 롤백 이후 후속 배포에서도 이전 상태를 유지해야 하면 해당 변경을 main에서 되돌립니다.
