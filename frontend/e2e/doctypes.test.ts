import { test, expect } from '@playwright/test';

/**
 * DocType CRUD E2E 테스트
 *
 * 각 테스트는 고유한 name을 사용하여 반복 실행 시 충돌을 방지한다.
 * 실행 순서는 파일 내 정의 순서와 동일한다 (serial).
 */
// 테스트 실행 간 공유되는 DocType 식별자
let createdName = '';
let createdTitle = '';

test.describe.serial('DocType CRUD', () => {

test('DocType 생성', async ({ page }) => {
  // 고유 이름 생성 (밀리초 타임스탬프 활용)
  createdName = `test_dt_${Date.now()}`;
  createdTitle = `테스트 DocType ${Date.now()}`;

  await page.goto('/doc-types/new');

  // name 및 title 입력
  await page.fill('input[placeholder="예: leave_request"]', createdName);
  await page.fill('input[placeholder="예: 휴가신청"]', createdTitle);

  // 필드 추가 (text 타입, 필수)
  await page.click('button:has-text("필드 추가")');

  // 새로 추가된 필드 행에서 편집 버튼 클릭
  await page.click('button:has-text("편집")');

  // 필드 폼 작성
  //   표시명 input — FieldEditForm 내 첫 번째 input
  const editInputs = page.locator('input[style*="width: 180px"]');
  await editInputs.nth(0).fill('메모');       // 표시명
  await editInputs.nth(1).fill('memo');       // 키 이름

  // 타입은 기본 text이므로 유지, 필수 체크박스 체크
  await page.click('label:has-text("필수") input[type="checkbox"]');

  // 완료 버튼 클릭하여 편집 폼 닫기
  await page.click('button:has-text("완료")');

  // 저장 클릭
  await page.click('button:has-text("저장")');

  // 생성 성공 시 detail 페이지로 리다이렉트됨 (URL에 UUID 포함)
  await page.waitForURL(/\/doc-types\/[a-f0-9-]+$/);

  // 페이지에서 생성된 name이 표시됨
  await expect(page.locator('h2')).toHaveText(createdName);
});

test('DocType 목록 조회', async ({ page }) => {
  await page.goto('/doc-types');

  // 테이블에 생성된 DocType의 name이 표시되어야 함
  await expect(page.locator('table')).toContainText(createdName);
  await expect(page.locator('table')).toContainText(createdTitle);
});

test('DocType 제목 수정', async ({ page }) => {
  await page.goto('/doc-types');

  // 생성된 DocType 이름을 클릭하여 detail 페이지로 이동
  await page.click(`a:has-text("${createdName}")`);
  await page.waitForURL(/\/doc-types\/[a-f0-9-]+$/);

  // 제목 input 수정
  const newTitle = `수정된 제목 ${Date.now()}`;
  const titleInput = page.locator('input').nth(0); // detail 페이지의 제목 input
  await titleInput.clear();
  await titleInput.fill(newTitle);

  // Form Designer 탭이 활성화된 상태에서 저장 클릭
  await page.click('button:has-text("저장")');

  // 저장 후 제목이 반영되어야 함
  await expect(titleInput).toHaveValue(newTitle);

  createdTitle = newTitle;
});

test('DocType 삭제', async ({ page }) => {
  await page.goto('/doc-types');

  // 삭제 버튼 클릭 (해당 행의 삭제 버튼)
  const row = page.locator('tr', { has: page.locator(`a:has-text("${createdName}")`) });
  const deleteBtn = row.locator('button:has-text("삭제")');

  // confirm() 다이얼로그를 수락하기 위한 핸들러 등록 (클릭 전에 등록해야 함)
  page.once('dialog', (dialog) => dialog.accept());
  await deleteBtn.click();

  // 삭제된 후 해당 행이 테이블에서 사라져야 함
  await expect(page.locator('table')).not.toContainText(createdName);
});

}); // end describe.serial
