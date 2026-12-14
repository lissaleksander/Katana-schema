import { acts, addActivity, addCoaches, createMonth, expect, panel, start, test } from './helpers';

// Frågetecknet: vit lapp med svart ram och rött frågetecken
const MISSING_RED = 'rgb(224, 20, 44)';
const WHITE = 'rgb(255, 255, 255)';
const BLACK = 'rgb(0, 0, 0)';

/** Texten på lapparna i passet, i ordning: coachnamn följt av ett "?" per coach som saknas. */
const chips = (page: Parameters<typeof acts>[0], date: string) => acts(page, date).locator('.act-coaches .chip');

test.beforeEach(async ({ page }) => {
  await start(page);
  await createMonth(page);
});

test('ett pass visar ett frågetecken för varje coach som saknas, efter coachnamnen', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  // Typens standard är tre coacher
  await expect(panel(page).getByLabel('Antal coacher')).toHaveValue('3');
  await expect(chips(page, '2026-10-13')).toHaveText(['?', '?', '?']);
  await expect(panel(page).locator('.panel-warning')).toContainText('3 coacher saknas');

  await addCoaches(page, ['Coach 6', 'Coach 4']);
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', '?']);
  await expect(panel(page).locator('.panel-warning')).toContainText('1 coach saknas');
  await expect(page.getByTestId('warning-summary')).toHaveText('1 coach saknas på 1 pass');
  await expect(acts(page, '2026-10-13').locator('.chip-missing')).toHaveCSS('color', MISSING_RED);
  await expect(acts(page, '2026-10-13').locator('.chip-missing')).toHaveCSS('border-top-color', BLACK);

  await addCoaches(page, ['Coach 1']);
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', 'Coach 1']);
  await expect(acts(page, '2026-10-13')).not.toHaveClass(/warn/);
  await expect(page.getByTestId('warning-summary')).toHaveCount(0);
});

test('antalet coacher justeras på passet, 1–10, och går att ångra', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await addCoaches(page, ['Coach 6', 'Coach 4']);
  const count = panel(page).getByLabel('Antal coacher');
  await expect(count.locator('option')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);

  await count.selectOption('5');
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', '?', '?', '?']);
  await expect(page.getByTestId('warning-summary')).toHaveText('3 coacher saknas på 1 pass');

  // Lika många som coacherna: inga frågetecken och ingen varning
  await count.selectOption('2');
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4']);
  await expect(acts(page, '2026-10-13')).not.toHaveClass(/warn/);
  // Färre än coacherna på passet går inte att välja
  await expect(count.locator('option[value="1"]')).toBeDisabled();
  await expect(count.locator('option[value="2"]')).toBeEnabled();

  await page.keyboard.press('ControlOrMeta+z');
  await expect(count).toHaveValue('5');

  // Tillbaka till typens antal med ett klick
  await panel(page).getByRole('button', { name: 'Använd typens antal (3)' }).click();
  await expect(count).toHaveValue('3');
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', '?']);
  await expect(panel(page).getByRole('button', { name: /Använd typens antal/ })).toHaveCount(0);
});

test('en coach till på ett fullt pass höjer antalet, och platsen finns kvar om coachen tas bort', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  const count = panel(page).getByLabel('Antal coacher');
  await addCoaches(page, ['Coach 6', 'Coach 4', 'Coach 1']);
  await expect(count).toHaveValue('3');

  await addCoaches(page, ['Coach 2']);
  await expect(count).toHaveValue('4');
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', 'Coach 1', 'Coach 2']);
  await expect(acts(page, '2026-10-13')).not.toHaveClass(/warn/);

  await panel(page).getByRole('button', { name: 'Ta bort Coach 2 från passet' }).click();
  await expect(count).toHaveValue('4');
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', 'Coach 1', '?']);
  await expect(page.getByTestId('warning-summary')).toHaveText('1 coach saknas på 1 pass');

  // Tillbaka till typens antal tar bort den tomma platsen
  await panel(page).getByRole('button', { name: 'Använd typens antal (3)' }).click();
  await expect(count).toHaveValue('3');
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', 'Coach 1']);
});

test('typens antal gäller alla pass av typen som inte har fått ett eget', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await addCoaches(page, ['Coach 1']);
  await addActivity(page, '2026-10-14', '7–9 år klass');
  await addCoaches(page, ['Coach 2']);
  await panel(page).getByLabel('Antal coacher').selectOption('4'); // eget antal
  await addActivity(page, '2026-10-15', 'Red band');
  await expect(page.getByTestId('warning-summary')).toHaveText('8 coacher saknas på 3 pass');

  await page.getByRole('button', { name: 'Aktivitetstyper' }).click();
  const dlg = page.getByTestId('types-dialog');
  await expect(dlg.locator('[data-type-id="t6"]').getByLabel('Antal coacher')).toHaveValue('3');
  await dlg.locator('[data-type-id="t6"]').getByLabel('Antal coacher').selectOption('1');
  await dlg.getByRole('button', { name: 'Klar' }).click();

  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 1']);
  await expect(chips(page, '2026-10-14')).toHaveText(['Coach 2', '?', '?', '?']);
  await expect(chips(page, '2026-10-15')).toHaveText(['?', '?', '?']);
  await expect(page.getByTestId('warning-summary')).toHaveText('6 coacher saknas på 2 pass');

  // Ett nytt pass av typen får det nya antalet
  await addActivity(page, '2026-10-16', '7–9 år klass');
  await expect(panel(page).getByLabel('Antal coacher')).toHaveValue('1');
  await expect(chips(page, '2026-10-16')).toHaveText(['?']);
});

test('frågetecknen syns i visningsläget och i bilden, och nya luckor märks efter export', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await addCoaches(page, ['Coach 6', 'Coach 4', 'Coach 1']);
  await addActivity(page, '2026-10-14', '7–9 år klass');
  await addCoaches(page, ['Coach 2']);

  await page.getByRole('button', { name: 'Visa', exact: true }).click();
  const sheet = page.getByTestId('sheet');
  await expect(sheet.locator('[data-date="2026-10-13"] .act-coaches .chip')).toHaveText(['Coach 6', 'Coach 4', 'Coach 1']);
  await expect(sheet.locator('[data-date="2026-10-14"] .act-coaches .chip')).toHaveText(['Coach 2', '?', '?']);
  await expect(sheet.locator('.chip-missing').first()).toHaveCSS('background-color', WHITE);
  await expect(sheet.locator('.chip-missing').first()).toHaveCSS('color', MISSING_RED);
  await expect(sheet.locator('.chip-missing').first()).toHaveCSS('border-top-color', BLACK);
  await page.getByRole('button', { name: 'Redigera' }).click();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportera PNG' }).click();
  await downloadPromise;
  await expect(page.locator('.month-header .badge-published')).toContainText('Publicerad');
  await expect(page.locator('.month-header')).not.toContainText('Ändrad efter senaste export');

  // En coach tas bort → ett nytt frågetecken i bilden → månaden är ändrad
  await acts(page, '2026-10-13').click();
  await panel(page).getByRole('button', { name: 'Ta bort Coach 1 från passet' }).click();
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', '?']);
  await expect(page.locator('.month-header')).toContainText('Ändrad efter senaste export');
});

test('klick på ett frågetecken väljer passet och öppnar coachlistan i panelen', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await addActivity(page, '2026-10-14', 'Red band'); // nu är passet den 14:e valt
  const toggle = panel(page).getByRole('button', { name: '+ Lägg till coach' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  // Frågetecken på ett annat pass i kalendern
  await acts(page, '2026-10-13').locator('.chip-missing').first().click();
  await expect(acts(page, '2026-10-13')).toHaveClass(/selected/);
  await expect(panel(page).getByLabel('Typ')).toHaveValue('t6');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  // Listan ligger kvar öppen, så flera luckor fylls i rad
  await panel(page).locator('.coach-picker .chip', { hasText: /^Coach 6$/ }).click();
  await panel(page).locator('.coach-picker .chip', { hasText: /^Coach 4$/ }).click();
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 6', 'Coach 4', '?']);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  // Ett vanligt klick på ett annat pass stänger listan
  await acts(page, '2026-10-14').locator('.act-title').click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  // Frågetecknet i panelen öppnar den igen
  await panel(page).locator('.panel-coaches .chip-missing').first().click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await panel(page).locator('.coach-picker .chip', { hasText: /^Coach 9$/ }).click();
  await expect(chips(page, '2026-10-14')).toHaveText(['Coach 9', '?', '?']);

  // Med tangentbord: Enter på frågetecknet öppnar listan, och passet väljs som vanligt
  await acts(page, '2026-10-13').locator('.act-title').click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await acts(page, '2026-10-14').locator('.chip-missing').first().focus();
  await page.keyboard.press('Enter');
  await expect(acts(page, '2026-10-14')).toHaveClass(/selected/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

test('snabbtilldelning: klick på ett frågetecken lägger till den valda coachen men tar aldrig bort den', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await addActivity(page, '2026-10-14', 'Red band');
  await page.keyboard.press('Escape'); // avmarkera
  await page.locator('.coach-list').getByRole('button', { name: 'Coach 5', exact: true }).click();

  await acts(page, '2026-10-13').locator('.chip-missing').first().click();
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 5', '?', '?']);
  // Coachlistan öppnas inte i det här läget
  await expect(panel(page).getByRole('button', { name: '+ Lägg till coach' })).toHaveAttribute('aria-expanded', 'false');
  // Ett klick till på ett frågetecken tar inte bort coachen (det gör bara ett klick på själva passet)
  await acts(page, '2026-10-13').locator('.chip-missing').first().click();
  await expect(chips(page, '2026-10-13')).toHaveText(['Coach 5', '?', '?']);
  await acts(page, '2026-10-14').locator('.chip-missing').last().click();
  await expect(chips(page, '2026-10-14')).toHaveText(['Coach 5', '?', '?']);
  await expect(page.locator('.assign-banner')).toContainText('2 pass i oktober 2026');
});

test('frågetecknen går inte att klicka på i visningsläget', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await expect(acts(page, '2026-10-13').locator('button.chip-missing')).toHaveCount(3);
  await page.getByRole('button', { name: 'Visa', exact: true }).click();
  const sheet = page.getByTestId('sheet');
  await expect(sheet.locator('.chip-missing')).toHaveCount(3);
  await expect(sheet.locator('button')).toHaveCount(0);
});

test('kopierad månad utan coacher visar alla luckor', async ({ page }) => {
  await addActivity(page, '2026-10-13', '7–9 år klass');
  await addCoaches(page, ['Coach 6', 'Coach 4']);
  await panel(page).getByLabel('Antal coacher').selectOption('2');
  await createMonth(page, { month: 'november', copyFrom: 'Oktober 2026', withoutCoaches: true });
  await page.getByTestId('new-month-summary').getByRole('button', { name: 'OK' }).click();
  // Andra tisdagen i oktober (13/10) → andra tisdagen i november (10/11); passets eget antal följer med
  await expect(page.locator('.calendar-edit .day[data-date="2026-11-10"] .act-coaches .chip')).toHaveText(['?', '?']);
});
