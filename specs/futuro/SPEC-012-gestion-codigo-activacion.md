# SPEC-012: Gestión de código de activación (licenciamiento)

> **Prioridad: P1 — ALTA (protección / anti-copia)**

## 1. Problema (¿por qué?)
La app es una PWA que se distribuye y cualquiera puede instalarla/ejecutarla sin autorización. Se requiere que solo los **clientes autorizados** la usen, y que una **copia ilegal** (usar la app o un código de activación en otro dispositivo) no funcione.

## 2. Objetivo (¿qué logramos?)
La app exige un **código de activación** (dado por el programador) para funcionar. La licencia queda **atada al dispositivo (blueprint)**. Existe un **registro en el servidor** de clientes y sus activaciones, para que el programador pueda activar/desactivar. La app **sigue funcionando offline** una vez activada (internet solo se requiere para activar/verificar).

## 3. Alcance (¿qué se hace?) — checklist
- [ ] **Registro en el servidor:** clientes + activaciones (cliente, blueprint, código de activación, estado).
- [ ] **Activación (una sola vez, online):** el cliente envía `blueprint + código` → el servidor valida que el código sea válido y **no esté activo en otro dispositivo** → registra la activación → devuelve OK. El cliente **conserva su código de activación** localmente.
- [ ] **Persistencia en el cliente:** guarda `código de activación` + `blueprint` + estado en `localStorage`.
- [ ] **Chequeo al iniciar la app:** si el estado local es válido, arranca; si no → alerta **"NO AUTORIZADO"** y termina. (Offline: verifica el marcador local; ver decisión §5 sobre revocación.)
- [ ] **Flujo "celular dañado":** el programador **desactiva** esa activación en el servidor → el móvil previo queda invalidado → permite una **nueva activación**. Así la copia ilegal no funciona.
- [ ] **Anti-copia:** reutilizar el mismo código en otro dispositivo (blueprint distinto) es **rechazado** por el servidor.
- [ ] Alerta **"NO AUTORIZADO"** y cierre de la app si la activación no es válida.

## 4. Fuera de alcance (lo que NO se hace ahora)
- ❌ Cifrado del backup (SPEC-006/001) — no relacionado.
- ❌ Multi-dispositivo simultáneo / sincronización (app single-device).
- ❌ Renovación/expiración automática de licencia (si se desea, evaluar aparte).
- ❌ Compra/pago en línea (el pago es por fuera de la app).

## 5. Decisiones / preguntas abiertas (lo que falta definir para aprobar)
- [ ] **Revocación offline.** Para que un dispositivo desactivado "ya no pueda usarse", necesita consultar el servidor. ¿Cómo se maneja si el cliente está **offline**? Opciones: (a) chequeo **online al iniciar** + período de gracia offline (p. ej. funciona offline hasta N días sin verificar), o (b) solo se verifica online (offline no funciona tras activar, contradice "solo la primera vez"), o (c) el arranque offline siempre permite y la revocación solo aplica cuando el dispositivo se conecta. **Recomendado:** (a) con gracia.
- [ ] **¿Qué es el "blueprint del móvil"?** Propuesta: fingerprint = `UUID` (generado y persistido en localStorage) + datos básicos del dispositivo (userAgent, resolución). Advertir que en PWA no es 100% fiable.
- [ ] **Formato del código de activación.** Ej. `XXXX-XXXX-XXXX-XXXX` (alfanumérico), legible y no trivial.
- [ ] **Backend.** ¿Qué tecnología? (función serverless / DB mínima). Necesario para el registro de activaciones.

## 6. Criterios de aceptación (¿cómo sé que quedó bien?)
1. Instalo la app sin activar → no arranca; muestra alerta "NO AUTORIZADO".
2. Ingreso un código válido (online) → la app se activa y **conserva** el código; a partir de ahí funciona **offline**.
3. Uso el mismo código en otro dispositivo → el servidor **lo rechaza** (copia ilegal no funciona).
4. El programador **desactiva** una activación → ese dispositivo deja de ser válido (según política offline de §5).
5. Con "celular dañado", el programador desactiva y permite una nueva activación → el nuevo dispositivo activa y el previo queda invalidado.
6. Al iniciar sin activación válida → alerta "NO AUTORIZADO" y la app termina.

## 7. Archivos que probablemente tocaré
- `src/utils/activation.js` — lógica local: `activar(codigo)`, `estaActivada()`, persistencia en `localStorage`, hash/comparación.
- `App.jsx` — **gate de arranque**: si no está activada, muestra la pantalla de activación o la alerta "NO AUTORIZADO" y termina.
- **Backend (serverless)** — registro de clientes/activaciones: `activate`, `deactivate`, `check`.
- (posible) `src/features/Activacion/` — UI de activación (ingresar código).

## 8. Riesgos / notas
- **PWA:** el fingerprint del dispositivo no es 100% fiable; el diseño **disuade fraude casual** y dificulta la copia masiva, pero no es blindaje ante un atacante técnico. La defensa real es el **registro del servidor + límites + desactivación**.
- **Offline vs revocación:** un dispositivo desactivado solo deja de funcionar cuando consulta el servidor (ver §5). El arranque offline puede requerir un **período de gracia**.
- El código de activación viaja en el cliente; si se guarda en `localStorage`, un atacante podría leerlo. La atadura al blueprint + registro del servidor es lo que limita su reuso.

## 9. Estado
- [x] En definición (se puede crear/tocar; aún no se implementa)
- [ ] Totalmente definida — pendiente de aprobar
- [ ] Aprobada / en implementación
- [ ] Done
