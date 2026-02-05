import { chromium, expect } from '@playwright/test';
import { fileURLToPath } from 'url';
import path from 'path';

// ESM 호환: __dirname 대신 import.meta.url 사용
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 저장할 경로 — playwright.config.ts의 storageState 경로와 일치해야 함
const authFile = path.resolve(__dirname, '.state/auth.json');

/**
 * Keycloak PKCE 로그인 플로우를 실행하고 인증된 세션 상태를 파일로 저장한다.
 * 이후 테스트 프로젝트는 이 파일을 storageState로 재사용한다.
 *
 * 흐름:
 *   /login → "Sign in" 클릭 → Keycloak 로그인 폼 작성 → 제출
 *   → /callback (PKCE 토큰 교환) → / (홈 페이지)
 */
export default async function () {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // 1. 로그인 페이지 방문
  await page.goto('http://localhost:85/login');

  // 2. PKCE 플로우 시작 버튼 클릭
  await page.click('button:has-text("Sign in with Keycloak")');

  // 3. Keycloak 로그인 폼이 표시될 때까지 대기 후 작성
  //    Keycloak 24.x 기본 폼 셀렉터: #username, #password
  await page.waitForSelector('#username', { timeout: 15_000 });
  await page.fill('#username', 'admin');
  await page.fill('#password', 'admin');
  await page.click('#kc-login');

  // 3.5 Keycloak 초기 VERIFY_PROFILE required action 처리 (첫 로그인 시만 발생)
  //     #firstName이 나타나면 VERIFY_PROFILE 폼; 아니면 바로 콜백/홈으로 간다.
  const verifyOrHome = await Promise.race([
    page.waitForSelector('#firstName', { timeout: 10_000 }).then(() => 'verify'),
    page.waitForURL('http://localhost:85/', { timeout: 10_000 }).then(() => 'home'),
  ]);
  if (verifyOrHome === 'verify') {
    await page.fill('#firstName', 'Admin');
    await page.fill('#lastName', 'User');
    await page.click('input[type="submit"]');
    await page.waitForURL('http://localhost:85/', { timeout: 15_000 });
  }

  // 4. 홈 페이지 도착 확인
  await expect(page.locator('h1')).toHaveText('IRMS');

  // 5. 세션 상태 저장 (sessionStorage의 irms_access_token 포함)
  await page.context().storageState({ path: authFile });

  await browser.close();
}
