import { test, expect } from '@playwright/test';

/**
 * 문서 CRUD E2E 테스트
 *
 * beforeAll에서 독립적으로 DocType을 생성하여, doctypes.test.ts와의 의존성을 제거한다.
 * 테스트 간 공유되는 문서 URL을 serial로 구성하여 순차 검증한다.
 */
let docTypeUrl = '';   // DocType detail 페이지 URL
let documentUrl = '';  // 생성된 문서 편집 URL
let fieldName = '';    // 테스트용 필드 키 이름

test.describe.serial('문서 CRUD', () => {

test.beforeAll(async ({ browser }) => {
  // --- DocType 생성 (문서 테스트에 사용할 DocType) ---
  const page = await browser.newPage();
  const dtName = `doc_test_${Date.now()}`;
  fieldName = 'subject';

  await page.goto('http://localhost:85/doc-types/new');

  await page.fill('input[placeholder="예: leave_request"]', dtName);
  await page.fill('input[placeholder="예: 휴가신청"]', `문서 테스트용 ${Date.now()}`);

  // 필드 추가
  await page.click('button:has-text("필드 추가")');
  await page.click('button:has-text("편집")');

  const editInputs = page.locator('input[style*="width: 180px"]');
  await editInputs.nth(0).fill('제목');            // 표시명
  await editInputs.nth(1).fill(fieldName);        // 키 이름 = subject

  await page.click('label:has-text("필수") input[type="checkbox"]');
  await page.click('button:has-text("완료")');
  await page.click('button:has-text("저장")');

  // detail 페이지 URL 저장
  await page.waitForURL(/\/doc-types\/[a-f0-9-]+$/);
  docTypeUrl = page.url();

  await page.close();
});

test('문서 생성', async ({ page }) => {
  // DocType detail → 문서 탭 → 문서 생성 버튼
  await page.goto(docTypeUrl);
  await page.click('button:has-text("문서")');           // 탭 전환
  await page.click('a:has-text("문서 생성")');           // 생성 링크 클릭

  // DocumentPage 로드 후 폼 작성
  await page.waitForSelector('h2:has-text("문서 생성")');

  // DynamicForm의 subject 필드 (text input)
  await page.fill('input[type="text"]', '첫 번째 테스트 문서');

  // 저장
  await page.click('button:has-text("저장")');

  // 저장 성공 시 DocType detail 페이지로 리다이렉트
  await page.waitForURL(docTypeUrl);

  // 문서 목록 탭에서 생성된 문서 확인
  await page.click('button:has-text("문서")');
  await expect(page.locator('table')).toContainText('draft');
});

test('문서 편집', async ({ page }) => {
  await page.goto(docTypeUrl);
  await page.click('button:has-text("문서")');

  // 문서 목록에서 첫 번째 문서 클릭 (UUID 링크)
  const docLink = page.locator('table a').first();
  await docLink.click();

  // 문서 편집 페이지 로드
  await page.waitForSelector('h2:has-text("문서 편집")');

  // 기존 값을 수정
  const input = page.locator('input[type="text"]');
  await input.clear();
  await input.fill('수정된 테스트 문서');

  await page.click('button:has-text("저장")');

  // 저장 후 DocType detail로 리다이렉트
  await page.waitForURL(docTypeUrl);

  // 수정된 문서를 다시 열어 값이 반영되었는지 확인
  await page.click('button:has-text("문서")');
  await page.locator('table a').first().click();
  await page.waitForSelector('h2:has-text("문서 편집")');

  // 현재 URL을 후속 삭제 테스트에서 사용
  documentUrl = page.url();

  await expect(page.locator('input[type="text"]')).toHaveValue('수정된 테스트 문서');
});

test('문서 삭제', async ({ page }) => {
  // 이전 테스트에서 저장된 편집 URL로 직접 이동
  await page.goto(documentUrl);
  await page.waitForSelector('h2:has-text("문서 편집")');

  // 삭제 버튼 클릭 (편집 페이지 오른쪽에 위치)
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('button:has-text("삭제")');

  // 삭제 후 DocType detail 페이지로 리다이렉트
  await page.waitForURL(docTypeUrl);

  // 문서 탭에서 문서가 사라졌는지 확인 (문서 0개이면 테이블 미렌더)
  await page.click('button:has-text("문서")');
  await expect(page.locator('body')).not.toContainText('draft');
});

}); // end describe.serial
