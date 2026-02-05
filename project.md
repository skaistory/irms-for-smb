# [개요 문서] 내부 업무 및 기록 관리 웹서비스 (IRMS)

## 1. 프로젝트 목적

소규모 스타트업의 운영 효율성을 높이기 위해 **유연한 문서 구조(Dynamic Schema)**와 **정교한 권한 관리(RBAC/ABAC)**를 지원하는 내부 업무 플랫폼을 구축한다. 사용자는 코드 수정 없이 UI를 통해 업무 형식을 정의하고 관리할 수 있다.

## 2. 핵심 비즈니스 로직 및 기능

### 2.1. 동적 문서 관리 (DocType & Form Designer)

- **DocType 정의**: 업무별(예: 휴가신청, 비품구매, 회의록) 고유 스키마 설정.
- **Form Designer**: Drag & Drop 또는 UI 설정을 통해 필드(Text, Number, Date, Select 등)를 동적으로 구성.
- **Life Cycle(워크플로우)**: 문서 상태(초안 -> 검토 -> 승인 -> 완료)에 따른 상태 전이 정의.

### 2.2. 권한 및 인증 (Keycloak 연동)

- **다중 그룹/역할**: 사용자는 하나 이상의 그룹에 소속됨.
- **세부 권한 제어**: DocType 및 생명주기 상태별로 '읽기, 쓰기, 수정, 삭제, 승인' 권한을 그룹 단위로 차등 부여.
- **Single Sign-On (SSO)**: Keycloak을 통한 중앙 집중식 인증 관리.

### 2.3. 출력 및 리포팅 (Print Template)

- **Template 엔진**: HTML/Handlebars 등을 활용하여 문서 형식별 출력 양식 등록.
- **PDF 변환**: 저장된 데이터를 템플릿에 매핑하여 표준 PDF 파일 생성.

---

## 3. 기술 스택 (Tech Stack)

|**구분**|**기술**|**비고**|
|---|---|---|
|**Backend**|Python (FastAPI 또는 Django Ninja)|비동기 처리 및 빠른 API 개발|
|**Frontend**|React or Vue.js (TypeScript)|SPA(Single Page Application) 구성|
|**Identity**|Keycloak|OIDC 기반 인증 및 권한 관리|
|**Database**|PostgreSQL|JSONB 타입을 활용한 동적 스키마 저장|
|**PDF Render**|WeasyPrint or Playwright|HTML 기반 PDF 생성|
|**Infrastructure**|Docker, Docker Compose|환경 격리 및 간편 배포|

---

## 4. 시스템 아키텍처 및 데이터 흐름

### 4.1. 서비스 구조 (Docker Compose)

1. **Reverse Proxy (Nginx)**: 클라이언트 요청 라우팅 및 SSL 종단점.
2. **Frontend Container**: 빌드된 SPA 정적 파일 서빙.
3. **Backend API Container**: 비즈니스 로직 및 DocType 엔진 엔진 구동.
4. **Keycloak Container**: 사용자 인증 및 권한 서버.
5. **Database Container**: 사용자 정보(Keycloak용) 및 문서 데이터 저장.

### 4.2. 데이터 스키마 전략

동적 DocType 처리를 위해 **PostgreSQL의 JSONB** 필드를 활용한다.

- `DocType Metadata`: 필드 구성, 데이터 타입, Validation 규칙 저장.
- `Document Content`: 실제 입력된 데이터를 JSON 형태로 저장하여 스키마 변경에 유연하게 대응.

---

## 5. 단계별 개발 로드맵

### 1단계: 기반 구조 설정 (Foundation)

- Docker Compose 환경 구성 (PostgreSQL, Keycloak).
- Backend-Keycloak OIDC 연동 모듈 개발.
- 기본 SPA 프레임워크 및 라우팅 설정.

### 2단계: DocType 엔진 및 Form Designer

- 메타데이터 기반의 동적 폼 렌더링 엔진 개발.
- UI 기반 Form Designer 프로토타입 구현.
- 문서 CRUD 기능 개발.

### 3단계: 워크플로우 및 권한 고도화

- 상태 전이(State Transition) 로직 구현.
- Keycloak 그룹/역할 정보를 매핑한 세부 권한 필터링(Middleware) 적용.

### 4단계: 출력 시스템 및 안정화

- PrintTemplate 등록 기능 및 PDF 변환 모듈 연동.
- 사용자 피드백 반영 및 UI/UX 최적화.
