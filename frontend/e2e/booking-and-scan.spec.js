import { expect, test } from '@playwright/test';

const PASSWORD = 'Motdepasse1';

async function register(page, role, name) {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto('/inscription');
  await page.getByText(role, { exact: true }).click();
  await page.getByLabel(/^Nom/).fill(name);
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByText('Compte créé.')).toBeVisible();
}

async function createEvent(page, title) {
  await page.goto('/organisateur/evenements/nouveau');
  await page.getByLabel('Titre').fill(title);
  await page.getByLabel('Description').fill('Événement créé par le test de bout en bout.');
  await page.getByLabel('Début').fill('2035-05-10T09:00');
  await page.getByLabel('Fin').fill('2035-05-10T12:00');
  await page.getByLabel('Nom du lieu').fill('Amphi A');
  await page.getByLabel('Ville', { exact: true }).fill('Alger');
  await page.getByRole('button', { name: 'Créer l’événement' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  return page.url().split('/').pop();
}

async function scan(page, token) {
  await page.getByLabel('Saisir le code du billet').fill(token);
  await page.getByRole('button', { name: 'Vérifier ce code' }).click();
  return page.getByRole('alertdialog');
}

test('créer, réserver, entrer une fois, puis être refusé', async ({ browser }) => {
  const organizer = await (await browser.newContext()).newPage();
  await register(organizer, 'Organisateur', 'Club E2E');
  const eventId = await createEvent(organizer, 'Conférence de bout en bout');

  const participantContext = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const participant = await participantContext.newPage();
  await register(participant, 'Participant', 'Nadia Test');
  await participant.goto(`/evenements/${eventId}`);
  await participant.getByRole('radio', { name: /Standard/ }).check();
  await participant.getByRole('button', { name: 'Réserver mon billet' }).click();
  await expect(participant.getByText('VALIDE', { exact: true })).toBeVisible();
  await participant.getByRole('button', { name: 'Copier le code du billet' }).click();
  const token = await participant.evaluate(() => navigator.clipboard.readText());

  await organizer.goto(`/organisateur/evenements/${eventId}/scanner`);
  let result = await scan(organizer, `${token.slice(0, -3)}AAA`);
  await expect(result).toHaveAttribute('data-outcome', 'BILLET_INVALIDE');
  await result.getByRole('button').click();

  result = await scan(organizer, token);
  await expect(result).toHaveAttribute('data-outcome', 'ACCEPTE');
  await expect(result).toContainText('Nadia Test');
  await result.getByRole('button').click();

  result = await scan(organizer, token);
  await expect(result).toHaveAttribute('data-outcome', 'DEJA_SCANNE');
  await expect(result).toContainText(/Déjà scanné à \d{2}:\d{2}/);

  await participant.reload();
  await expect(participant.getByText('UTILISE', { exact: true })).toBeVisible();
});
