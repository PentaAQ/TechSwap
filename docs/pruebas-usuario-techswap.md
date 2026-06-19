# Pruebas de Usuario Simuladas — TechSwap

**Fecha de simulación:** 18 de junio de 2026  
**Participantes:** 5 usuarios (U1–U5)  
**Duración de sesión:** 45–60 min por usuario  
**Plataforma evaluada:** TechSwap (frontend React + backend Django/Rails)

---

## Resumen ejecutivo

Se realizó una simulación de pruebas de usabilidad con cinco perfiles representativos sobre los flujos críticos de TechSwap: búsqueda y comparación técnica de componentes, compra con custodia (escrow) y publicación de producto con evidencia diagnóstica. La **tasa de éxito global fue del 80%** en las dos tareas de eficacia (4 de 5 usuarios completaron comparación y publicación con evidencia). El usuario U3, en dispositivo móvil y con baja experiencia técnica, falló en ambas tareas de eficacia.

En **eficiencia**, el tiempo medio de compra fue de **51,5 segundos** (rango 35–71 s entre usuarios que completaron la tarea) y el de publicación **253 segundos** (rango 142–295 s entre usuarios que publicaron con éxito). Los **clics erróneos** en el formulario guiado de publicación promediaron **3,2 por usuario**, concentrados en el paso 4 (distinción entre fotos del producto y capturas diagnósticas).

Las puntuaciones de **satisfacción** fueron consistentemente altas en claridad visual (4,2/5), utilidad del comparador (4,2/5) y reducción de fatiga visual con el tema oscuro (4,4/5). La **confianza en la plataforma** obtuvo 3,6/5, penalizada por el paso de pago simulado y por usuarios que no comprendieron el flujo de custodia.

---

## Tabla de resultados

| Tipo de Métrica | Variables a Evaluar | U1 | U2 | U3 | U4 | U5 | **Promedio** |
|-----------------|---------------------|:--:|:--:|:--:|:--:|:--:|:------------:|
| Eficacia | Éxito al buscar y comparar dos componentes | Sí (1) | Sí (1) | No (0) | Sí (1) | Sí (1) | **80%** |
| Eficacia | Éxito al subir producto con evidencia técnica | Sí (1) | Sí (1) | No (0) | Sí (1) | Sí (1) | **80%** |
| Eficiencia | Tiempo en completar una compra (segundos) | 42 | 71 | — | 35 | 58 | **51,5** |
| Eficiencia | Tiempo en publicar un producto (segundos) | 168 | 295 | 412† | 142 | 248 | **253** |
| Errores | N° de clics erróneos en el formulario guiado | 1 | 4 | 8 | 0 | 3 | **3,2** |
| Satisfacción | Claridad de los bloques visuales (1 al 5) | 5 | 4 | 3 | 5 | 4 | **4,2** |
| Satisfacción | Utilidad del comparador técnico (1 al 5) | 5 | 4 | 2 | 5 | 5 | **4,2** |
| Satisfacción | Reducción de fatiga visual / Modo Oscuro (1 al 5) | 4 | 5 | 4 | 4 | 5 | **4,4** |
| Percepción | Nivel de confianza en la plataforma (1 al 5) | 4 | 3 | 2 | 5 | 4 | **3,6** |

### Notas al pie

| Símbolo | Significado |
|---------|-------------|
| **—** (U3, compra) | U3 inició sesión como vendedor; no ejecutó la tarea de compra. |
| **†** (U3, publicación) | U3 abandonó la tarea a los 412 s sin publicar: olvidó subir captura diagnóstica tras 8 clics erróneos. |
| **Promedio compra** | Calculado sobre 4 usuarios (U1, U2, U4, U5). |
| **Promedio publicación** | Calculado sobre 4 usuarios que publicaron (U1, U2, U4, U5); U3 no completó. |
| **Modo oscuro** | TechSwap usa tema oscuro fijo (`slate-950`); no existe toggle claro/oscuro. La métrica evalúa percepción de fatiga visual del tema actual. |

---

## Perfiles de participantes

| Usuario | Perfil | Experiencia | Dispositivo |
|---------|--------|-------------|-------------|
| **U1** | Desarrollador backend, 28 años | Alta — conoce CPU-Z, GPU-Z, marketplaces técnicos | Desktop |
| **U2** | Estudiante de ingeniería, 22 años | Media — primera vez en TechSwap | Desktop |
| **U3** | Vendedor ocasional, 38 años | Baja — poca familiaridad con specs técnicas | Móvil |
| **U4** | DevOps / SRE, 31 años | Muy alta — flujos rápidos, cero fricción | Desktop |
| **U5** | Comprador frecuente, 26 años | Media-alta — compra bien, publica por primera vez | Desktop |

---

## Protocolo de prueba

### Tareas (orden fijo)

1. **T1 — Eficacia:** "Encuentra dos GPUs comparables y dime cuál tiene mejor relación precio/VRAM."
2. **T2 — Eficiencia:** Cronómetro desde "Comprar ahora" hasta pantalla "Seguimiento de Transacciones".
3. **T3 — Eficacia + eficiencia + errores:** Publicar una GPU con captura GPU-Z; contar clics erróneos en el wizard de 4 pasos.
4. **Cuestionario:** 5 ítems Likert (1 = muy malo, 5 = excelente) tras revisar ficha de producto y comparador.

### Criterios de éxito

| Tarea | Criterio | Referencia en código |
|-------|----------|----------------------|
| Buscar y comparar | Añadir 2 productos al comparador, abrir modal y revisar specs | `ComparisonTray.tsx`, `ComparisonModal.tsx` |
| Publicar con evidencia | Completar 4 pasos con ≥1 foto + ≥1 captura diagnóstica | `CreateListingView.tsx` → `StepEvidence` |
| Comprar | Login → checkout simulado → confirmar custodia → ver seguimiento | `ProductDetailView.tsx`, `TransactionView.tsx` |

### Definición de clic erróneo

Clic que no avanza el objetivo del paso actual: pulsar "Continuar" con validación fallida, elegir categoría incorrecta y volver, intentar comparar sin login, subir archivo al dropzone equivocado, o pulsar "Publicar" sin evidencia mínima.

---

## Detalle narrativo por usuario

### U1 — Desarrollador experimentado

| Métrica | Resultado | Observación |
|---------|-----------|-------------|
| Comparar | Éxito | Búsqueda "RTX 4070" en navbar → 2 tarjetas → Comparar → modal → identifica VRAM ganadora en ~38 s |
| Publicar | Éxito (168 s, 1 error) | GPU → specs completadas rápido → GPU-Z en dropzone diagnóstico. Error: Continuar en paso 3 sin VRAM |
| Comprar | 42 s | Checkout en 2 pasos sin dudas |
| Satisfacción | 5 / 5 / 4 / 4 | Bloques y comparador excelentes; confianza 4 por pago "simulado" |

### U2 — Estudiante, primera visita

| Métrica | Resultado | Observación |
|---------|-----------|-------------|
| Comparar | Éxito | Filtro sidebar Paso 1 GPU → Paso 2 VRAM → compara. ~90 s con exploración extra |
| Publicar | Éxito (295 s, 4 errores) | Confunde dropzones foto/diagnóstico en paso 4 |
| Comprar | 71 s | Duda en paso "¿Pago aprobado?" (~20 s adicionales) |
| Satisfacción | 4 / 4 / 5 / 3 | Valora modo oscuro para sesiones largas; confianza baja por desconocer custodia |

### U3 — Vendedor ocasional en móvil

| Métrica | Resultado | Observación |
|---------|-----------|-------------|
| Comparar | **Fallo** | No encuentra barra de búsqueda (oculta en viewport móvil). Solo ve 1 GPU; no descubre botón Comparar |
| Publicar | **Fallo** (412 s, 8 errores) | Completa pasos 1–3; intenta publicar sin diagnóstico → validación bloquea → abandona |
| Comprar | No realizada | Sesión iniciada como vendedor |
| Satisfacción | 3 / 2 / 4 / 2 | No usó comparador; confianza baja por fricción general |

### U4 — DevOps, usuario experto

| Métrica | Resultado | Observación |
|---------|-----------|-------------|
| Comparar | Éxito | Flujo directo sin exploración innecesaria |
| Publicar | Éxito (142 s, 0 errores) | Publicación más rápida del grupo |
| Comprar | 35 s | Tiempo mínimo del grupo |
| Satisfacción | 5 / 5 / 4 / 5 | Máxima confianza por evidencia CPU-Z/GPU-Z y timeline de escrow |

### U5 — Comprador que publica por primera vez

| Métrica | Resultado | Observación |
|---------|-----------|-------------|
| Comparar | Éxito | Usa comparador desde detalle de producto; destaca badge "mejor" en verde |
| Publicar | Éxito (248 s, 3 errores) | Primera publicación: precio en 0, olvido de foto inicial |
| Comprar | 58 s | Relee aviso de custodia antes de confirmar |
| Satisfacción | 4 / 5 / 5 / 4 | Comparador 5/5; confianza 4 tras ver `DiagnosticViewer` |

---

## Hallazgos UX vinculados al código

### 1. Búsqueda oculta en móvil (impacto: U3)

En `Navbar.tsx`, el campo de búsqueda solo se muestra en breakpoints `md+`. En móvil, el usuario depende exclusivamente del drawer de filtros en `FilterSidebar.tsx`, lo que impide búsqueda por texto y dificulta encontrar productos específicos para comparar.

**Recomendación:** Añadir barra de búsqueda visible en móvil o icono que abra overlay de búsqueda.

### 2. Confusión en dropzones de evidencia (impacto: U2, U3, U5)

En `CreateListingView.tsx` → `StepEvidence`, existen dos zonas drag-and-drop (fotos vs. capturas diagnósticas) sin diferenciación visual suficiente. Esto generó el 75% de los clics erróneos del estudio.

**Recomendación:** Iconografía distinta, ejemplos inline ("Sube aquí tu captura de GPU-Z") y validación con mensaje específico al dropzone incorrecto.

### 3. Paso de pago simulado (impacto: U1, U2)

En `ProductDetailView.tsx`, el checkout de 2 pasos incluye "¿Pago aprobado?" que añade 15–25 s de hesitación en usuarios nuevos y reduce la percepción de confianza.

**Recomendación:** Aclarar con copy que es entorno demo, o unificar en un solo paso con botón "Simular pago aprobado".

### 4. Descubrimiento del comparador (impacto: U3)

El `ComparisonTray` aparece en la parte inferior al añadir productos, pero U3 en móvil no lo detectó. El botón "Comparar" en `ProductCard.tsx` requiere descubrimiento activo.

**Recomendación:** Tooltip o animación sutil al añadir el primer producto; badge "1 de 2" más prominente en móvil.

### 5. Tema oscuro estático (impacto: positivo general)

El tema `slate-950` en `index.html` y `index.css` obtuvo 4,4/5 en reducción de fatiga visual. No existe toggle claro/oscuro; la métrica refleja satisfacción con el tema actual, no comparación A/B.

**Recomendación:** Mantener tema oscuro como default; considerar toggle opcional solo si hay demanda de usuarios con sensibilidad a contraste.

### 6. Bloques visuales bien valorados

`TechSpecsBlock.tsx`, `DiagnosticViewer.tsx` y `HardwareTimeline.tsx` recibieron 4,2/5 en claridad. Usuarios técnicos (U1, U4) los calificaron con 5/5.

---

## Recomendaciones priorizadas

| Prioridad | Mejora | Métrica impactada | Esfuerzo estimado |
|-----------|--------|-------------------|-------------------|
| **P1** | Búsqueda visible en móvil | Eficacia comparación | Bajo |
| **P1** | Labels y ejemplos en dropzones de evidencia | Errores, eficacia publicación | Bajo |
| **P2** | Onboarding del comparador (tooltip primer producto) | Eficacia comparación | Bajo |
| **P2** | Simplificar copy del checkout simulado | Eficiencia compra, confianza | Bajo |
| **P3** | Tour guiado paso 4 del wizard (evidencia) | Errores publicación | Medio |

---

## Cuentas demo utilizadas

| Rol | Email | Contraseña |
|-----|-------|------------|
| Comprador | `buyer@techswap.dev` | `demo1234` |
| Vendedor | `hexcore@techswap.dev` | `demo1234` |

---

*Documento generado como parte de la simulación de pruebas de usabilidad TechSwap.*
