// Pruebas de la página con el servidor de Apps Script simulado (no gasta IA ni manda mails).
import { test, expect } from '@playwright/test';

const ENDPOINT = '**/macros/s/**';

const filaCherry = {
  fecha: '2026-12-02T10:00:00-03:00', consulta: '¿Tienen tomate cherry?', categoria: 'precio_stock',
  urgente: false, producto: 'Plantín de tomate cherry', zona: null, cantidad: null,
  borrador: 'Sí, sale $1800.', estado: 'borrador',
};

function simular(page, { post, ultimas = [] }) {
  let pedidosPost = 0;
  page.route(ENDPOINT, async (route) => {
    const req = route.request();
    if (req.method() === 'GET') {
      return route.fulfill({ json: { ok: true, filas: ultimas } });
    }
    pedidosPost++;
    return post(route, req);
  });
  return { cuantosPost: () => pedidosPost };
}

test('manda la consulta y aparece en el panel', async ({ page }) => {
  let cuerpo;
  simular(page, {
    post: (route, req) => {
      cuerpo = JSON.parse(req.postData());
      expect(req.headers()['content-type']).toContain('text/plain');
      return route.fulfill({ json: { ok: true, fila: filaCherry } });
    },
  });
  await page.goto('/');
  await page.getByLabel('Tu consulta').fill('¿Tienen tomate cherry?');
  await page.getByRole('button', { name: 'Mandar consulta' }).click();
  await expect(page.getByRole('status')).toContainText('Listo');
  await expect(page.locator('#lista')).toContainText('Sí, sale $1800.');
  expect(cuerpo.consulta).toBe('¿Tienen tomate cherry?');
  expect(cuerpo.trampa).toBe('');
  expect(cuerpo.idNavegador).toMatch(/^[a-z0-9-]{8,64}$/);
});

test('tope agotado muestra ejemplos', async ({ page }) => {
  simular(page, { post: (route) => route.fulfill({ json: { ok: false, motivo: 'tope_dia' } }) });
  await page.goto('/');
  await page.getByLabel('Tu consulta').fill('¿Tienen albahaca?');
  await page.getByRole('button', { name: 'Mandar consulta' }).click();
  await expect(page.getByRole('status')).toContainText('La demo llegó a su límite de hoy');
  await expect(page.locator('#aviso-ejemplos')).toBeVisible();
  await expect(page.locator('#lista .tarjeta')).toHaveCount(8);
});

test('endpoint caído no cuelga la página', async ({ page }) => {
  simular(page, { post: (route) => route.fulfill({ status: 500, body: 'error' }) });
  await page.goto('/');
  await page.getByLabel('Tu consulta').fill('¿Tienen albahaca?');
  await page.getByRole('button', { name: 'Mandar consulta' }).click();
  await expect(page.getByRole('status')).toContainText('No pudimos procesar tu consulta');
  await expect(page.getByRole('status')).not.toContainText(/error tuyo|incorrect/i);
  await expect(page.getByRole('button', { name: 'Mandar consulta' })).toBeEnabled();
});

test("muestra HTML como texto", async ({ page }) => {
  const ataque = "<img src=x onerror=\"window.hackeado=1\">";
  simular(page, { post: (r) => r.fulfill({ json: { ok: true, fila: { ...filaCherry, consulta: ataque, borrador: ataque } } }) });
  await page.goto("/");
  await page.getByLabel("Tu consulta").fill("hola, ¿tienen menta?");
  await page.getByRole("button", { name: "Mandar consulta" }).click();
  await expect(page.locator("#lista")).toContainText(ataque);
  await expect(page.locator("#lista img")).toHaveCount(0);
  expect(await page.evaluate(() => window.hackeado)).toBeUndefined();
});

test('consulta vacía no se manda', async ({ page }) => {
  const s = simular(page, { post: (r) => r.fulfill({ json: { ok: true, fila: filaCherry } }) });
  await page.goto('/');
  await page.getByLabel('Tu consulta').fill('   ');
  await page.getByRole('button', { name: 'Mandar consulta' }).click();
  await expect(page.getByRole('status')).toContainText('Escribí tu consulta');
  expect(s.cuantosPost()).toBe(0);
});

test("al cargar muestra ejemplos y no le pide nada al servidor", async ({ page }) => {
  let pedidos = 0;
  await page.route(ENDPOINT, (route) => { pedidos++; return route.fulfill({ json: { ok: true } }); });
  await page.goto("/");
  await expect(page.locator("#lista .tarjeta")).toHaveCount(8);
  await expect(page.locator("#aviso-ejemplos")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(pedidos).toBe(0);
});

test("tu consulta aparece arriba de los ejemplos", async ({ page }) => {
  simular(page, { post: (r) => r.fulfill({ json: { ok: true, fila: filaCherry } }) });
  await page.goto("/");
  await page.getByLabel("Tu consulta").fill("¿Tienen tomate cherry?");
  await page.getByRole("button", { name: "Mandar consulta" }).click();
  await expect(page.locator("#lista .tarjeta").first()).toContainText("Sí, sale $1800.");
  await expect(page.locator("#lista .tarjeta")).toHaveCount(9);
});

test("con el almacenamiento del navegador bloqueado igual se puede mandar", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("bloqueado"); } });
  });
  simular(page, { post: (r) => r.fulfill({ json: { ok: true, fila: filaCherry } }) });
  await page.goto("/");
  await page.getByLabel("Tu consulta").fill("¿Tienen tomate cherry?");
  await page.getByRole("button", { name: "Mandar consulta" }).click();
  await expect(page.getByRole("status")).toContainText("Listo");
});
