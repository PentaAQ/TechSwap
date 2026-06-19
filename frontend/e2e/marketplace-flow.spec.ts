import { test, expect } from "@playwright/test";

test.describe("TechSwap marketplace flows", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("visitor can publish a GPU and see it in marketplace", async ({ page }) => {
    await page.getByRole("button", { name: /Publicar artículo/i }).click();
    await page.getByText("GPU").click();
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.getByLabel("Título").fill("RTX 4070 Test Listing E2E");
    await page.getByLabel("Descripción").fill("Tarjeta gráfica en excelente estado para pruebas e2e.");
    await page.getByLabel("Precio pedido (USD)").fill("650");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Publicar artículo" }).click();

    await expect(page.getByText("Publicación creada.")).toBeVisible();
    await page.getByRole("button", { name: "Ver en mercado" }).click();
    await expect(page.getByRole("heading", { name: "RTX 4070 Test Listing E2E" })).toBeVisible();
  });

  test("logged-in buyer can purchase and track escrow", async ({ page }) => {
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();

    await page.getByRole("button", { name: "Mercado" }).click();
    const firstProduct = page.locator("article").first();
    await firstProduct.click();
    await page.getByRole("button", { name: "Comprar ahora" }).click();
    await page.getByRole("button", { name: /Confirmar y bloquear custodia/i }).click();

    await expect(page.getByText("Seguimiento de Transacciones")).toBeVisible();
    await page.getByRole("button", { name: /Simular siguiente paso/i }).click();
    await expect(page.getByText("Enviado")).toBeVisible();
  });

  test("seller can edit listing and deactivate from my listings", async ({ page }) => {
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();

    await page.getByRole("button", { name: "Publicar artículo" }).click();
    await page.getByText("RAM").click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByLabel("Título").fill("RAM DDR5 32GB E2E Edit");
    await page.getByLabel("Descripción").fill("Kit de memoria para prueba de edición e2e.");
    await page.getByLabel("Precio pedido (USD)").fill("120");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Publicar artículo" }).click();

    await page.getByRole("button", { name: /Ver mis publicaciones/i }).click();
    await page.getByRole("button", { name: "Editar" }).click();
    await page.getByLabel("Precio (USD)").fill("99");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("$99")).toBeVisible();

    await page.getByRole("button", { name: "Desactivar" }).click();
    await page.getByRole("button", { name: "Mercado" }).click();
    await expect(page.getByText("RAM DDR5 32GB E2E Edit")).not.toBeVisible();
  });

  test("data persists after reload via localStorage", async ({ page }) => {
    await page.getByRole("button", { name: "Publicar artículo" }).click();
    await page.getByText("SSD").click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByLabel("Título").fill("SSD Persist E2E");
    await page.getByLabel("Descripción").fill("Disco de prueba para persistencia local.");
    await page.getByLabel("Precio pedido (USD)").fill("80");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Publicar artículo" }).click();
    await page.getByRole("button", { name: "Ver en mercado" }).click();
    await expect(page.getByRole("heading", { name: "SSD Persist E2E" })).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Mercado" }).click();
    await expect(page.getByText("SSD Persist E2E")).toBeVisible();
  });
});
