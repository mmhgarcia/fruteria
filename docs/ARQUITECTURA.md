# ARQUITECTURA — Frutería POS

> **Guía rápida de referencia** para localizar el componente o módulo funcional que atiende cada necesidad del sistema.
> Si vas a pedir un cambio, busca primero aquí el archivo responsable.

---

## 🧱 Visión General

- **Tipo:** PWA offline-first empaquetada con **Capacitor** (Android/iOS).
- **UI:** React 18 + Vite 5 + JSX.
- **Persistencia:** **IndexedDB nativo** (DB `fruteria-db` v9) + **localStorage** para estado efímero.
- **Backend:** Ninguno. Todo el procesamiento es client-side.
- **Dashboard:** Resumen del día al iniciar la app (configurable), con KPIs, alertas de stock, valor de inventario y top productos.
- **Reportes:** Exportación PDF con `jsPDF` + `jspdf-autotable`.
- **Arquitectura en transición:** componentes React → casos de uso → puertos/adaptadores. Las funcionalidades aún no migradas conservan el acceso previo mediante `utils/` y `features/`.

## 🔄 Continuidad: feature `catalog`

- **Estado:** el slice contiene componentes, casos de uso, reglas de dominio, puerto de repositorio, adaptador IndexedDB y datos semilla. `App.jsx` inyecta los casos de uso; los componentes no dependen del composition root global.
- **Flujos integrados:** productos, categorías y ramos usan los casos de uso del slice. Ramos Comerciales está disponible desde Configuración y el menú lateral; la selección inicial carga ramos activos desde IndexedDB y siembra los predeterminados si faltan. No se permite eliminar categorías con productos asociados ni ramos referenciados por productos/categorías o asignados a la empresa.
- **Base compartida:** la conexión y las migraciones de IndexedDB permanecen en infraestructura compartida. Los datos semilla y el CRUD específico pertenecen al slice `catalog`.
- **Validación de esta integración:** pruebas enfocadas de Catálogo: 10/10 aprobadas; `npm run build` aprobado.
- **Hito de reorganización del catálogo:** commit `6f5df02` (`refactor: organizar slice de catálogo e IndexedDB compartido`).
- **Punto de partida de esta migración:** commit `629a2c9` (`refactor: agregar migraciones IndexedDB explícitas`).
- **Último commit del repositorio:** `50ba424` (`refactor: crear slice reports`). El último hito específico de Catálogo sigue siendo `4494b66`.
- **Para retomar en un chat nuevo:** «Sigamos con la feature `catalog` de Frutería; revisa la sección “Continuidad: feature catalog” en docs/ARQUITECTURA.md para el estado actual».

---

## 🔄 Continuidad: feature `inventory`

- **Estado:** dominio, casos de uso, puertos, adaptadores y componentes de Inventario están agrupados bajo `src/features/inventory`. El punto de composición del slice está en `createInventoryFeature.js`; `App.jsx` inyecta los casos de uso a la UI.
- **Integración:** checkout conserva su confirmación atómica de venta + stock en el repositorio de ventas y consume las reglas de stock mediante la API pública de Inventario. IndexedDB y su esquema continúan siendo infraestructura compartida.
- **Estado:** slice reorganizado bajo `src/features/inventory`; Checkout consume sus reglas de stock mediante la API pública y conserva el descuento atómico al confirmar ventas.

---

## 🔄 Continuidad: feature `checkout`

- **Estado:** UI, dominio, hook del carrito, caso de uso, puerto y adaptador están agrupados bajo `src/features/checkout`; `App.jsx` coordina el flujo con catálogo e inventario.
- **Alcance:** selección de productos, carrito persistido en `fruteria-cart`, pagos mixtos, confirmación de venta y ticket.
- **Integración:** la confirmación conserva una transacción atómica para venta, stock e historial. Reports realiza consultas de lectura mediante su propio adaptador.
- **Persistencia:** reutiliza IndexedDB compartido; no cambia el esquema ni las claves locales.
- **Validación del corte:** 30 pruebas enfocadas aprobadas en cálculos, pagos, dominio, confirmación, persistencia atómica y consulta de ventas.

## 🔄 Continuidad: feature `reports`

- **Estado:** dominio, casos de uso, puerto, adaptador IndexedDB y modales de reportes están agrupados bajo `src/features/reports`.
- **Independencia:** Reports define su propio repositorio de consultas de solo lectura y no depende del repositorio de escritura de Checkout. Ambos usan la infraestructura IndexedDB compartida.
- **Dashboard:** `DashboardModal` permanece como compositor de la aplicación porque combina ventas, Catálogo e Inventario; recibe los casos de uso mediante inyección.
- **Persistencia:** consultas de la store `sales`; sin cambios al esquema IndexedDB ni a los datos.
- **Validación del corte:** 11 pruebas enfocadas aprobadas para API de feature, cálculos, casos de uso, consulta IndexedDB y rangos de fecha.

## 🔄 Continuidad: feature `exchange-rates`

- **Estado:** dominio, casos de uso, puertos, adaptadores, hook y UI están agrupados bajo `src/features/exchange-rates`.
- **Integración:** `App.jsx` recibe los casos de uso desde `compositionRoot` y los inyecta al hook y al componente; la UI del slice no importa la raíz global.
- **Persistencia:** conserva el histórico BCV en `historico_tasas` y la tasa activa en `fruteria-tasa`; no cambia datos ni esquema.
- **Compatibilidad:** `features/TasaBcv/services/tasaService.js` continúa como fachada para consumidores legacy; no forma parte del slice.
- **Validación del corte:** 4 pruebas enfocadas aprobadas en dominio, casos de uso y ensamblaje del slice.

## 🔄 Continuidad: feature `logs`

- **Estado:** dominio, casos de uso, puertos, adaptadores y visor están agrupados bajo `src/features/logs`.
- **Integración:** `App.jsx` inyecta los casos de uso al visor. La raíz de composición conserva exports legacy para consumidores que migrarán junto con Settings.
- **Persistencia:** se conservan la store `logs` y la clave `fruteria-alert-read-at`; el saneamiento de PINs legacy permanece al leer y respaldar.
- **Compatibilidad:** `src/utils/logService.js` sigue como fachada para consumidores anteriores.
- **Validación del corte:** 6 pruebas enfocadas aprobadas entre dominio, ensamblaje y persistencia IndexedDB de Logs.

## 🔄 Continuidad: feature `security`

- **Estado:** dominio, casos de uso, puertos, adaptadores y `PinPrompt` están agrupados bajo `src/features/security`.
- **Integración:** `App.jsx`, Settings y Backup reciben los casos de uso por inyección; Security no depende directamente de Logs.
- **Auditoría:** el puerto `securityAuditPort` es implementado en la raíz de composición mediante `logsUseCases`, preservando la alerta tras tres intentos fallidos.
- **Persistencia:** se mantienen `fruteria-auth-session`, `fruteria-pin-blocked-until` y PIN con hash SHA-256.
- **Compatibilidad:** `src/utils/hash.js` y `src/utils/session.js` permanecen como fachadas temporales.
- **Validación del corte:** 4 pruebas enfocadas aprobadas en dominio, sesión, verificación de PIN y auditoría inyectada.

## 🔄 Continuidad: feature `settings`

- **Estado:** casos de uso, puerto, adaptador y hook están agrupados bajo `src/features/settings`.
- **Composición:** `SettingsModal` permanece en la aplicación y coordina preferencias, Security, Inventory, Exchange Rates, Logs y Backup.
- **Almacenamiento:** conserva la clave `fruteria-settings`; la infraestructura compartida fusiona actualizaciones para preservar campos administrados por otras features.
- **Integración:** Inventory lee la política de valoración desde el documento compartido sin depender del adaptador de Settings.
- **Validación del corte:** 4 pruebas enfocadas aprobadas para casos de uso, ensamblaje y preservación de campos compartidos.

## 🔄 Continuidad: feature `backup`

- **Estado:** dominio, casos de uso, puertos, adaptadores y `BackupModal` están agrupados bajo `src/features/backup`.
- **Integración:** `App.jsx` y `SettingsModal` reciben los casos de uso por inyección; la raíz de composición conecta persistencia, hashing de Security y auditoría de Logs.
- **Persistencia:** se conservan las stores respaldables, `backup_registry` y las claves existentes de localStorage; el esquema de IndexedDB no cambia.
- **Compatibilidad:** `src/utils/backupService.js` y las operaciones de backup exportadas por `src/utils/db.js` permanecen como fachadas.
- **Validación del corte:** 34 pruebas enfocadas aprobadas para esquema, envelope, ciclo de respaldos y registro IndexedDB.

---

## 📂 Índice de Archivos por Función

### 🎬 Punto de entrada y raíz

| Archivo | Función |
|---------|---------|
| [src/main.jsx](../src/main.jsx) | Entry point de React. Renderiza `<App />` en `#root`. |
| [src/App.jsx](../src/App.jsx) | **Orquestador principal.** Estado global, modales, carga inicial y coordinación del flujo de venta y cobro. Une las features. |
| [src/App.css](../src/App.css) | Estilos raíz y layout principal. |
| [src/index.css](../src/index.css) | Reset y variables CSS globales. |

---

### 🧩 Componentes de UI

#### Pantalla principal (flujo de venta)

| Componente | Función |
|------------|---------|
| [Header.jsx](../src/components/Header.jsx) | Encabezado con menú, tasa BCV activa, badge de stock (productos agotados / con stock bajo), badge de alertas (logs `ALERT` no leídos) y contador del carrito. |
| [ProductGrid.jsx](../src/features/checkout/components/ProductGrid.jsx) | Cuadrícula filtrable de productos por categoría y búsqueda. |
| [ProductCard.jsx](../src/features/checkout/components/ProductCard.jsx) | Tarjeta individual de producto. Al tocar → abre `WeightModal` o agrega directo si es `unidad`. |
| [CartModal.jsx](../src/features/checkout/components/CartModal.jsx) | Vista expandida del carrito lateral (modo pantalla completa para táctil). |
| [Ticket.jsx](../src/features/checkout/components/Ticket.jsx) | Carrito lateral compacto. Lista items, subtotal, botones «Vaciar» y «Cobrar». |
| [TicketPreview.jsx](../src/features/checkout/components/TicketPreview.jsx) | Vista previa imprimible del ticket tras cobrar (encabezado empresa, items, totales). |
| [WeightModal.jsx](../src/features/checkout/components/WeightModal.jsx) | Teclado numérico contextual: decimales si `um='kg'`, enteros si `um='unidad'`. Muestra subtotal en vivo. |
| [PaymentModal.jsx](../src/features/checkout/components/PaymentModal.jsx) | Modal de cobro. Soporta **pagos mixtos** (Pago Móvil, Efectivo, Divisa, Punto), IGTF opcional, vuelto. |

#### Navegación y configuración

| Componente | Función |
|------------|---------|
| [SideMenu.jsx](../src/components/SideMenu.jsx) | Menú lateral de navegación y encabezado con el nombre de empresa seguido de «(HEXAGONAL)». |
| [SettingsModal.jsx](../src/components/SettingsModal.jsx) | Configuración centralizada: empresa, PIN, tasa, ramos, categorías, productos, reportes, backup, logs, colores. |
| [RamoSetup.jsx](../src/components/RamoSetup.jsx) | Wizard inicial para asignar el **ramo comercial** cuando la app arranca por primera vez. |
| [RamoSelector.jsx](../src/features/catalog/components/RamoSelector.jsx) | Dropdown reutilizable de selección de ramo. |
| [PinPrompt.jsx](../src/features/security/components/PinPrompt.jsx) | Teclado de PIN; tres fallos generan una alerta sin guardar el PIN ingresado y activan bloqueo persistente. |

#### Administración

| Componente | Función |
|------------|---------|
| [RamosComerciales.jsx](../src/features/catalog/components/RamosComerciales.jsx) | CRUD de ramos comerciales. Checkbox «Asignar a Empresa». |
| [Categories.jsx](../src/features/catalog/components/Categories.jsx) | CRUD de categorías filtradas por ramo. |
| [Products.jsx](../src/features/catalog/components/Products.jsx) | CRUD de productos (con campo `ramoId`, `um`, precio USD). |
| [Inventory.jsx](../src/features/inventory/components/Inventory.jsx) | Gestión de inventario (entradas, mermas, ajustes, stock mínimo, historial). |
| [StockAlertModal.jsx](../src/features/inventory/components/StockAlertModal.jsx) | Modal de resumen de stock al tocar el badge del Header: agotados, stock bajo y sin definir. Botón «Ir a Inventario». |
| [InventoryValuationModal.jsx](../src/features/inventory/components/InventoryValuationModal.jsx) | Inventario Valorizado: valor del inventario según método de valoración, con exportación PDF (ver/compartir/descargar). |

#### Reportes y análisis

| Componente | Función |
|------------|---------|
| [DashboardModal.jsx](../src/components/DashboardModal.jsx) | Compositor de KPIs y top de ventas con alertas y valoración de Inventario; recibe dependencias por inyección. |
| [BackupModal.jsx](../src/features/backup/components/BackupModal.jsx) | Exportar/importar backups con casos de uso inyectados. |
| [LogsViewerModal.jsx](../src/features/logs/components/LogsViewerModal.jsx) | Visor fullscreen de logs (filtros por tipo, búsqueda, marcar leídas, limpiar) mediante casos de uso inyectados. |

---

### ⚙️ Servicios / Utilidades (`src/utils/`)

| Archivo | Función | Stores IndexedDB |
|---------|---------|------------------|
| [db.js](../src/utils/db.js) | Operaciones de ventas y exports de compatibilidad para el registro de backups y apertura de DB. El CRUD de productos está en `features/catalog`. | `sales`, `backup_registry` |
| [dashboard.js](../src/utils/dashboard.js) | Fachada de compatibilidad para combinar métricas de dominio con alertas e inventario del dashboard. | — |
| [backupService.js](../src/utils/backupService.js) | Fachada de compatibilidad para los casos de uso de la feature Backup. | — |
| [logService.js](../src/utils/logService.js) | Fachada de compatibilidad para la API de la feature Logs. | — |
| [format.js](../src/utils/format.js) | `formatCurrency` (Bs/USD, locale Venezuela), `formatQty` (kg/unidad). | — |
| [hash.js](../src/utils/hash.js) | Fachada `hashPin` a Web Crypto SHA-256 (64 chars hex); sin fallback débil. | — |
| [session.js](../src/utils/session.js) | Fachada de compatibilidad para sesión administrativa y bloqueo de PIN. | — |
| [pdfExport.js](../src/utils/pdfExport.js) | Generación de PDFs con `jsPDF` + `jspdf-autotable`. | — |

### Arquitectura hexagonal (migración inicial)

| Archivo | Función |
|---------|---------|
| [app/compositionRoot.js](../src/app/compositionRoot.js) | Conecta los casos de uso con sus adaptadores concretos. |
| [shared/infrastructure/indexeddb/database.js](../src/shared/infrastructure/indexeddb/database.js) | Esquema compartido de stores y migraciones explícitas versionadas de `fruteria-db`. |
| [features/backup/domain/backupSchema.js](../src/features/backup/domain/backupSchema.js) | Deriva las stores respaldables de la definición compartida de IndexedDB y declara las claves locales persistentes. |
| [features/backup/application/use-cases/backupService.js](../src/features/backup/application/use-cases/backupService.js) | Casos de uso de creación, validación, restauración, exportación y snapshots automáticos. |
| [features/backup/adapters/persistence/indexeddb/indexedDbBackupRepository.js](../src/features/backup/adapters/persistence/indexeddb/indexedDbBackupRepository.js) | Lee, restaura y administra el registro de backups en IndexedDB. |
| [features/catalog/application/ports/catalogRepository.js](../src/features/catalog/application/ports/catalogRepository.js) | Puerto de persistencia del catálogo, definido dentro de la feature. |
| [features/catalog/domain/](../src/features/catalog/domain) | Normalización de productos, categorías y ramos; ordenamiento puro de categorías. |
| [features/catalog/data/](../src/features/catalog/data) | Datos semilla del catálogo y lookup de ramos. |
| [features/checkout/domain/](../src/features/checkout/domain) | Totales del carrito, fotografía de venta y reglas puras de pagos. |
| [features/inventory/domain/stockPolicy.js](../src/features/inventory/domain/stockPolicy.js) | Clasificación de stock y reglas puras asociadas. |
| [features/inventory/domain/inventoryMovement.js](../src/features/inventory/domain/inventoryMovement.js) | Reglas de movimientos, stock resultante y valoración de costos. |
| [features/inventory/domain/inventoryValuation.js](../src/features/inventory/domain/inventoryValuation.js) | Cálculo puro del inventario valorizado, agrupación por categoría y filtro por ramo. |
| [features/reports/domain/salesReports.js](../src/features/reports/domain/salesReports.js) | Cálculos puros del resumen de ventas, ranking, tickets diarios y métricas del dashboard. |
| [features/reports/domain/dateRange.js](../src/features/reports/domain/dateRange.js) | Presets y conversión de rangos de fecha usados por Reportes. |
| [features/checkout/application/ports/salesRepository.js](../src/features/checkout/application/ports/salesRepository.js) | Contrato de persistencia y confirmación transaccional de ventas. |
| [features/reports/application/ports/reportsQueryRepository.js](../src/features/reports/application/ports/reportsQueryRepository.js) | Puerto de consulta de ventas por rango para Reportes. |
| [features/inventory/application/ports/inventoryRepository.js](../src/features/inventory/application/ports/inventoryRepository.js) | Contrato del puerto de movimientos de inventario. |
| [features/inventory/application/ports/inventorySettingsRepository.js](../src/features/inventory/application/ports/inventorySettingsRepository.js) | Contrato para consultar la política de valoración activa. |
| [features/checkout/application/use-cases/confirmSale.js](../src/features/checkout/application/use-cases/confirmSale.js) | Construye la venta con el dominio y coordina su confirmación. |
| [features/inventory/application/use-cases/registerInventoryMovement.js](../src/features/inventory/application/use-cases/registerInventoryMovement.js) | Valida y coordina entradas, mermas y ajustes; deriva el costo unitario del costo total de compra. |
| [features/inventory/application/use-cases/getInventoryOverview.js](../src/features/inventory/application/use-cases/getInventoryOverview.js) | Consulta productos, historial reciente y método de valoración para la pantalla de inventario. |
| [features/inventory/application/use-cases/getInventoryMovements.js](../src/features/inventory/application/use-cases/getInventoryMovements.js) | Consulta historial reciente o por producto y coordina la operación de descuento heredada. |
| [features/inventory/application/use-cases/setInventoryMinimumStock.js](../src/features/inventory/application/use-cases/setInventoryMinimumStock.js) | Valida y actualiza el stock mínimo de un producto. |
| [features/inventory/application/use-cases/getInventoryValuation.js](../src/features/inventory/application/use-cases/getInventoryValuation.js) | Obtiene productos y política de valoración y construye el reporte. |
| [features/reports/application/use-cases/getSalesReports.js](../src/features/reports/application/use-cases/getSalesReports.js) | Consulta ventas por rango y prepara resumen, ranking, tickets diarios o métricas del dashboard. |
| [features/checkout/adapters/persistence/indexeddb/indexedDbSalesRepository.js](../src/features/checkout/adapters/persistence/indexeddb/indexedDbSalesRepository.js) | Implementa la transacción atómica de venta, stock e historial en IndexedDB. |
| [features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository.js](../src/features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository.js) | Consulta ventas por rango en modo de solo lectura. |
| [features/inventory/adapters/persistence/indexeddb/indexedDbInventoryRepository.js](../src/features/inventory/adapters/persistence/indexeddb/indexedDbInventoryRepository.js) | Consulta productos/historial y persiste entradas, ajustes, mermas y descuentos de stock en IndexedDB. |
| [features/inventory/adapters/storage/localStorage/inventorySettingsRepository.js](../src/features/inventory/adapters/storage/localStorage/inventorySettingsRepository.js) | Lee la política de valoración desde la configuración local. |
| [features/exchange-rates/domain/exchangeRate.js](../src/features/exchange-rates/domain/exchangeRate.js) | Normaliza y valida las tasas BCV y la tasa activa. |
| [features/exchange-rates/application/ports/exchangeRateRepository.js](../src/features/exchange-rates/application/ports/exchangeRateRepository.js) | Contrato del histórico de tasas BCV. |
| [features/exchange-rates/application/ports/activeExchangeRateRepository.js](../src/features/exchange-rates/application/ports/activeExchangeRateRepository.js) | Contrato para la tasa activa del POS. |
| [features/settings/application/ports/settingsRepository.js](../src/features/settings/application/ports/settingsRepository.js) | Contrato de lectura y persistencia de configuración. |
| [features/exchange-rates/application/use-cases/manageExchangeRates.js](../src/features/exchange-rates/application/use-cases/manageExchangeRates.js) | Casos de uso para el histórico y tasa activa BCV. |
| [features/settings/application/use-cases/manageSettings.js](../src/features/settings/application/use-cases/manageSettings.js) | Casos de uso de lectura y guardado de configuración. |
| [features/exchange-rates/adapters/persistence/indexeddb/indexedDbExchangeRateRepository.js](../src/features/exchange-rates/adapters/persistence/indexeddb/indexedDbExchangeRateRepository.js) | CRUD del histórico BCV en `historico_tasas`. |
| [features/exchange-rates/adapters/storage/localStorage/activeExchangeRateRepository.js](../src/features/exchange-rates/adapters/storage/localStorage/activeExchangeRateRepository.js) | Persistencia de la tasa activa en `fruteria-tasa`. |
| [features/settings/adapters/storage/localStorage/settingsRepository.js](../src/features/settings/adapters/storage/localStorage/settingsRepository.js) | Adaptador de preferencias sobre el documento compartido `fruteria-settings`. |
| [features/settings/hooks/useApplicationSettings.js](../src/features/settings/hooks/useApplicationSettings.js) | Estado React de configuración, sincronizado mediante casos de uso inyectados. |
| [shared/infrastructure/localStorage/settingsStorage.js](../src/shared/infrastructure/localStorage/settingsStorage.js) | Lee y fusiona el documento local compartido sin sobrescribir campos de otras features. |
| [features/exchange-rates/hooks/useActiveExchangeRate.js](../src/features/exchange-rates/hooks/useActiveExchangeRate.js) | Estado React de la tasa activa, sincronizado mediante los casos de uso inyectados. |
| [features/security/domain/adminSession.js](../src/features/security/domain/adminSession.js) | Reglas de duración, expiración y bloqueo por intentos fallidos del PIN. |
| [features/logs/domain/systemLog.js](../src/features/logs/domain/systemLog.js) | Tipos, validación, orden/filtros, saneamiento y conteo de alertas no leídas. |
| [features/security/application/use-cases/manageAdminSession.js](../src/features/security/application/use-cases/manageAdminSession.js) | Inicia, consulta y bloquea sesiones administrativas y el PIN. |
| [features/security/application/use-cases/verifyAdminPin.js](../src/features/security/application/use-cases/verifyAdminPin.js) | Hash y verificación de PIN, con migración de valores legacy a SHA-256. |
| [features/logs/application/use-cases/manageSystemLogs.js](../src/features/logs/application/use-cases/manageSystemLogs.js) | Alta, consulta, limpieza y lectura de logs/alertas. |
| [features/logs/adapters/persistence/indexeddb/indexedDbSystemLogRepository.js](../src/features/logs/adapters/persistence/indexeddb/indexedDbSystemLogRepository.js) | Persistencia de logs en IndexedDB; elimina PINs legacy de los detalles al leerlos. |
| [features/security/adapters/storage/localStorage/adminSessionRepository.js](../src/features/security/adapters/storage/localStorage/adminSessionRepository.js) | Persistencia local de sesión y bloqueo temporal por PIN. |
| [features/logs/adapters/storage/localStorage/alertReadAtRepository.js](../src/features/logs/adapters/storage/localStorage/alertReadAtRepository.js) | Persistencia del instante de lectura de alertas. |
| [features/security/adapters/security/webCryptoPinHasher.js](../src/features/security/adapters/security/webCryptoPinHasher.js) | Hash SHA-256 con Web Crypto; no usa algoritmos fallback débiles. |
| [features/logs/application/ports/systemLogRepository.js](../src/features/logs/application/ports/systemLogRepository.js) | Contrato de persistencia de logs. |
| [features/logs/application/ports/alertReadAtRepository.js](../src/features/logs/application/ports/alertReadAtRepository.js) | Contrato para registrar cuándo se leyeron las alertas. |
| [features/security/application/ports/adminSessionRepository.js](../src/features/security/application/ports/adminSessionRepository.js) | Contrato de persistencia de sesión y bloqueo de PIN. |
| [features/security/application/ports/pinHasher.js](../src/features/security/application/ports/pinHasher.js) | Contrato de hashing criptográfico del PIN. |
| [features/security/application/ports/securityAuditPort.js](../src/features/security/application/ports/securityAuditPort.js) | Contrato de auditoría que evita depender directamente de Logs. |
| [features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js](../src/features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js) | Implementa CRUD de productos, categorías y ramos en IndexedDB. |
| [features/catalog/application/use-cases/catalogProducts.js](../src/features/catalog/application/use-cases/catalogProducts.js) | Casos de uso de consulta, alta, edición, eliminación y semillas de productos. |
| [features/catalog/application/use-cases/catalogCategories.js](../src/features/catalog/application/use-cases/catalogCategories.js) | Casos de uso de categorías y reordenamiento. |
| [features/catalog/application/use-cases/catalogRamos.js](../src/features/catalog/application/use-cases/catalogRamos.js) | Casos de uso de consulta y CRUD de ramos comerciales. |

---

### 📊 Datos estáticos y compatibilidad (`src/data/`)

| Archivo | Función |
|---------|---------|

---

### 🪝 Hooks (`src/hooks/`)

| Archivo | Función |
|---------|---------|
| [useLocalStorage.js](../src/hooks/useLocalStorage.js) | `useState` sincronizado con localStorage. Usado para el carrito. |

---

### 🧬 Features / Módulos (`src/features/`)

#### `catalog/` — Productos, categorías y ramos

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/catalog/components/](../src/features/catalog/components) | UI de administración del catálogo; consume casos de uso inyectados. |
| [features/catalog/application/use-cases/](../src/features/catalog/application/use-cases) | Casos de uso de productos, categorías y ramos. |
| [features/catalog/application/ports/catalogRepository.js](../src/features/catalog/application/ports/catalogRepository.js) | Contrato del repositorio de catálogo. |
| [features/catalog/domain/](../src/features/catalog/domain) | Reglas puras y normalización de entidades del catálogo. |
| [features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js](../src/features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js) | Implementación IndexedDB del puerto del catálogo. |
| [features/catalog/data/](../src/features/catalog/data) | Semillas y datos de referencia de ramos. |

#### `inventory/` — Stock, movimientos y valoración

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/inventory/components/](../src/features/inventory/components) | UI de inventario, alertas y valorización; recibe los casos de uso por inyección. |
| [features/inventory/application/use-cases/](../src/features/inventory/application/use-cases) | Consulta del inventario, movimientos, mínimos y valoración. |
| [features/inventory/application/ports/](../src/features/inventory/application/ports) | Contratos de persistencia del inventario y configuración de valoración. |
| [features/inventory/domain/](../src/features/inventory/domain) | Reglas de stock, movimientos, costos y valorización. |
| [features/inventory/adapters/](../src/features/inventory/adapters) | Persistencia IndexedDB y lectura local del método de valoración. |
| [features/inventory/createInventoryFeature.js](../src/features/inventory/createInventoryFeature.js) | Ensambla los casos de uso con los adaptadores concretos del slice. |
| [features/inventory/index.js](../src/features/inventory/index.js) | API pública con reglas y constantes de inventario usadas por otros slices. |

#### `checkout/` — Venta, carrito y cobro

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/checkout/components/](../src/features/checkout/components) | Selección de productos, carrito, entrada de peso/unidades, cobro y ticket. |
| [features/checkout/hooks/useCheckoutCart.js](../src/features/checkout/hooks/useCheckoutCart.js) | Estado del carrito persistido en `fruteria-cart` y operaciones sobre sus items. |
| [features/checkout/hooks/useLocalStorage.js](../src/features/checkout/hooks/useLocalStorage.js) | Hook de persistencia local usado por el carrito de Checkout. |
| [features/checkout/domain/](../src/features/checkout/domain) | Totales, fotografía de venta y cálculos puros de pagos mixtos. |
| [features/checkout/application/use-cases/confirmSale.js](../src/features/checkout/application/use-cases/confirmSale.js) | Coordina la creación de la venta y su persistencia atómica. |
| [features/checkout/application/ports/salesRepository.js](../src/features/checkout/application/ports/salesRepository.js) | Contrato de persistencia de venta y confirmación transaccional. |
| [features/checkout/adapters/persistence/indexeddb/indexedDbSalesRepository.js](../src/features/checkout/adapters/persistence/indexeddb/indexedDbSalesRepository.js) | Persiste la venta, el descuento de stock y el movimiento en una transacción. |
| [features/checkout/createCheckoutFeature.js](../src/features/checkout/createCheckoutFeature.js) | Ensambla el caso de uso de confirmación con el repositorio. |
| [features/checkout/index.js](../src/features/checkout/index.js) | API pública de presentación, carrito y reglas de checkout. |

#### `reports/` — Análisis y consultas de ventas

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/reports/components/](../src/features/reports/components) | Modales de resumen, productos más vendidos y tickets diarios; reciben casos de uso por inyección. |
| [features/reports/domain/](../src/features/reports/domain) | Cálculos puros de reportes y rangos de fecha. |
| [features/reports/application/use-cases/](../src/features/reports/application/use-cases) | Consultas de resumen, ranking, tickets y métricas de ventas para el dashboard. |
| [features/reports/application/ports/reportsQueryRepository.js](../src/features/reports/application/ports/reportsQueryRepository.js) | Contrato de solo lectura para consultar ventas por rango. |
| [features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository.js](../src/features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository.js) | Implementación IndexedDB del puerto de consulta de Reportes, independiente del repositorio de escritura de Checkout. |
| [features/reports/createReportsFeature.js](../src/features/reports/createReportsFeature.js) | Ensambla los casos de uso con el repositorio de consultas inyectado. |
| [features/reports/index.js](../src/features/reports/index.js) | API pública de componentes, cálculos, rangos y ensamblaje de Reportes. |

#### `exchange-rates/` — Histórico de tasas BCV

| Archivo | Función |
|---------|---------|
| [features/exchange-rates/components/TasaBcv.jsx](../src/features/exchange-rates/components/TasaBcv.jsx) | UI para registrar/modificar/eliminar tasas manualmente. |
| [features/exchange-rates/hooks/useTasas.js](../src/features/exchange-rates/hooks/useTasas.js) | Hook de estado y acciones; recibe los casos de uso por inyección. |
| [features/exchange-rates/createExchangeRatesFeature.js](../src/features/exchange-rates/createExchangeRatesFeature.js) | Ensambla los casos de uso con los repositorios recibidos. |
| [features/exchange-rates/index.js](../src/features/exchange-rates/index.js) | API pública del slice. |
| [features/TasaBcv/services/tasaService.js](../src/features/TasaBcv/services/tasaService.js) | Fachada de compatibilidad legacy, fuera del slice. |

#### `logs/` — Eventos y alertas del sistema

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/logs/domain/](../src/features/logs/domain) | Tipos, validación, filtros, saneamiento y conteo de alertas no leídas. |
| [features/logs/application/use-cases/](../src/features/logs/application/use-cases) | Registro, consulta, limpieza y lectura de logs/alertas. |
| [features/logs/application/ports/](../src/features/logs/application/ports) | Contratos de persistencia del historial y fecha de lectura. |
| [features/logs/adapters/](../src/features/logs/adapters) | Persistencia IndexedDB y localStorage. |
| [features/logs/components/LogsViewerModal.jsx](../src/features/logs/components/LogsViewerModal.jsx) | Visor fullscreen; recibe casos de uso por inyección. |
| [features/logs/createLogsFeature.js](../src/features/logs/createLogsFeature.js) | Ensambla los casos de uso con los repositorios. |
| [features/logs/index.js](../src/features/logs/index.js) | API pública del slice. |

#### `security/` — PIN y sesión administrativa

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/security/domain/](../src/features/security/domain) | Reglas de sesión, duración, expiración y bloqueo por intentos. |
| [features/security/application/use-cases/](../src/features/security/application/use-cases) | Sesión, hashing, verificación y auditoría de intentos fallidos. |
| [features/security/application/ports/](../src/features/security/application/ports) | Contratos de sesión, hashing y auditoría inyectada. |
| [features/security/adapters/](../src/features/security/adapters) | Persistencia local y hash con Web Crypto SHA-256. |
| [features/security/components/PinPrompt.jsx](../src/features/security/components/PinPrompt.jsx) | Teclado y flujo de autenticación; recibe los casos de uso por inyección. |
| [features/security/createSecurityFeature.js](../src/features/security/createSecurityFeature.js) | Ensambla el slice con repositorio, hasher y puerto de auditoría. |
| [features/security/index.js](../src/features/security/index.js) | API pública del slice. |

#### `settings/` — Preferencias de la aplicación

| Archivo / carpeta | Función |
|-------------------|---------|
| [features/settings/application/](../src/features/settings/application) | Casos de uso y puerto para leer/guardar preferencias. |
| [features/settings/adapters/storage/localStorage/settingsRepository.js](../src/features/settings/adapters/storage/localStorage/settingsRepository.js) | Adaptador del slice sobre el almacenamiento compartido de ajustes. |
| [features/settings/hooks/useApplicationSettings.js](../src/features/settings/hooks/useApplicationSettings.js) | Hook de estado que recibe los casos de uso por inyección. |
| [features/settings/createSettingsFeature.js](../src/features/settings/createSettingsFeature.js) | Ensambla los casos de uso con el repositorio. |
| [features/settings/index.js](../src/features/settings/index.js) | API pública del slice. `SettingsModal` sigue siendo el compositor administrativo de la aplicación. |

---

## 🗄️ Modelo de Datos (IndexedDB `fruteria-db` v9)

| Store | Propósito | CRUD desde |
|-------|-----------|-----------|
| `products` | Catálogo de productos (precio USD, `um`, `ramoId`). | [Products.jsx](../src/features/catalog/components/Products.jsx), [indexedDbCatalogRepository.js](../src/features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js) |
| `categories` | Categorías con ícono y `ramoId`. | [Categories.jsx](../src/features/catalog/components/Categories.jsx), [indexedDbCatalogRepository.js](../src/features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js) |
| `ramos` | Ramos comerciales. | [RamosComerciales.jsx](../src/features/catalog/components/RamosComerciales.jsx), [indexedDbCatalogRepository.js](../src/features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository.js) |
| `sales` | Ventas realizadas (cabecera + items); Reportes solo consulta. | [confirmSale.js](../src/features/checkout/application/use-cases/confirmSale.js), [indexedDbSalesRepository.js](../src/features/checkout/adapters/persistence/indexeddb/indexedDbSalesRepository.js), [indexedDbSalesReportsRepository.js](../src/features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository.js) |
| `stock_movements` | Historial de movimientos de stock (`entrada`, `merma`, `ajuste`, `venta`). | [Inventory.jsx](../src/features/inventory/components/Inventory.jsx), [App.jsx](../src/App.jsx) (al cobrar) |
| `historico_tasas` | Historial de tasas BCV registradas. | [manageExchangeRates.js](../src/features/exchange-rates/application/use-cases/manageExchangeRates.js), [indexedDbExchangeRateRepository.js](../src/features/exchange-rates/adapters/persistence/indexeddb/indexedDbExchangeRateRepository.js) |
| `logs` | Eventos del sistema (INFO/WARNING/ERROR/FATAL/ALERT). | [manageSystemLogs.js](../src/features/logs/application/use-cases/manageSystemLogs.js), [indexedDbSystemLogRepository.js](../src/features/logs/adapters/persistence/indexeddb/indexedDbSystemLogRepository.js) |

---

## 💾 localStorage — Estado Efímero

| Clave | Contenido |
|-------|-----------|
| `fruteria-cart` | Items del carrito activo. |
| `fruteria-tasa` | Tasa USD→Bs activa (def. `36.50`), gestionada por el adaptador de tasa activa. |
| `fruteria-settings` | `companyName`, colores, `ramoId`, `pin` (hash), tiempos de sesión, `valuationMethod`, `mostrarDashboardAlInicio`; documento compartido actualizado por merge. |
| `fruteria-alert-read-at` | Timestamp ISO de última lectura de alertas. |
| `fruteria-auth-session` | Sesión administrativa y fecha de expiración; transitoria y excluida del backup. |
| `fruteria-pin-blocked-until` | Fecha de desbloqueo tras tres intentos errados; transitoria y excluida del backup. |

---

## 🎯 Guía Rápida: ¿Dónde toco para…?

| Necesidad | Archivo(s) a editar |
|-----------|---------------------|
| Cambiar UI de productos en venta | [ProductGrid.jsx](../src/features/checkout/components/ProductGrid.jsx), [ProductCard.jsx](../src/features/checkout/components/ProductCard.jsx) |
| Cambiar UI del carrito | [Ticket.jsx](../src/features/checkout/components/Ticket.jsx), [CartModal.jsx](../src/features/checkout/components/CartModal.jsx) |
| Modificar flujo de cobro | [PaymentModal.jsx](../src/features/checkout/components/PaymentModal.jsx), [App.jsx](../src/App.jsx) (coordinación de pago) |
| Cambiar formato de moneda | [format.js](../src/utils/format.js) |
| Agregar/quitar campo de producto | [Products.jsx](../src/features/catalog/components/Products.jsx), [catalogProducts.js](../src/features/catalog/application/use-cases/catalogProducts.js), [defaultProducts.js](../src/features/catalog/data/defaultProducts.js); si cambia keyPath o índices, [database.js](../src/shared/infrastructure/indexeddb/database.js) |
| Cambiar tasa activa o histórico | [TasaBcv.jsx](../src/features/exchange-rates/components/TasaBcv.jsx), [manageExchangeRates.js](../src/features/exchange-rates/application/use-cases/manageExchangeRates.js), [indexedDbExchangeRateRepository.js](../src/features/exchange-rates/adapters/persistence/indexeddb/indexedDbExchangeRateRepository.js), [activeExchangeRateRepository.js](../src/features/exchange-rates/adapters/storage/localStorage/activeExchangeRateRepository.js) |
| Personalizar ticket impresa | [TicketPreview.jsx](../src/features/checkout/components/TicketPreview.jsx) |
| Gestión de PIN / 3 intentos | [PinPrompt.jsx](../src/features/security/components/PinPrompt.jsx), [verifyAdminPin.js](../src/features/security/application/use-cases/verifyAdminPin.js), [adminSession.js](../src/features/security/domain/adminSession.js), [webCryptoPinHasher.js](../src/features/security/adapters/security/webCryptoPinHasher.js) |
| Inventario (stock, movimientos, descuento por venta) | [Inventory.jsx](../src/features/inventory/components/Inventory.jsx), [registerInventoryMovement.js](../src/features/inventory/application/use-cases/registerInventoryMovement.js), [indexedDbInventoryRepository.js](../src/features/inventory/adapters/persistence/indexeddb/indexedDbInventoryRepository.js), [App.jsx](../src/App.jsx) (caso de uso `confirmSale`) |
| Método de valoración de inventario (configurable) | [SettingsModal.jsx](../src/components/SettingsModal.jsx), [inventoryMovement.js](../src/features/inventory/domain/inventoryMovement.js), [getInventoryValuationMethod.js](../src/features/inventory/application/use-cases/getInventoryValuationMethod.js) |
| Cambiar o agregar tipo de log | [systemLog.js](../src/features/logs/domain/systemLog.js), [manageSystemLogs.js](../src/features/logs/application/use-cases/manageSystemLogs.js), [LogsViewerModal.jsx](../src/features/logs/components/LogsViewerModal.jsx) |
| Backup / restaurar datos | [BackupModal.jsx](../src/features/backup/components/BackupModal.jsx), [backupService.js](../src/features/backup/application/use-cases/backupService.js), [backupSchema.js](../src/features/backup/domain/backupSchema.js) |
| Reportes / PDFs | [SalesReportModal.jsx](../src/features/reports/components/SalesReportModal.jsx), [BestSellingProductsModal.jsx](../src/features/reports/components/BestSellingProductsModal.jsx), [DailyTicketsModal.jsx](../src/features/reports/components/DailyTicketsModal.jsx), [pdfExport.js](../src/utils/pdfExport.js) |
| Dashboard del día (KPIs, top, valor inventario) | [DashboardModal.jsx](../src/components/DashboardModal.jsx), [dashboard.js](../src/utils/dashboard.js), [dateRange.js](../src/features/reports/domain/dateRange.js) |
| Consultas y cálculos de reportes de ventas | [getSalesReports.js](../src/features/reports/application/use-cases/getSalesReports.js), [salesReports.js](../src/features/reports/domain/salesReports.js), [indexedDbSalesReportsRepository.js](../src/features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository.js) |
| Resumen de stock al tocar el badge del Header | [StockAlertModal.jsx](../src/features/inventory/components/StockAlertModal.jsx), [stockPolicy.js](../src/features/inventory/domain/stockPolicy.js) |
| Inventario valorizado (valor del stock) | [InventoryValuationModal.jsx](../src/features/inventory/components/InventoryValuationModal.jsx), [getInventoryValuation.js](../src/features/inventory/application/use-cases/getInventoryValuation.js) |
| Colores / tema | [App.jsx](../src/App.jsx) (lee `bgColor`/`textColor`), [SettingsModal.jsx](../src/components/SettingsModal.jsx) |
| Versión de DB / nuevas stores | Agregar una migración en [database.js](../src/shared/infrastructure/indexeddb/database.js); su inclusión en backup se deriva de la definición de store. |

---

## ⚠️ Convenciones Críticas

1. **Migraciones IndexedDB explícitas** — Todo cambio de esquema requiere una migración en `database.js`; las stores respaldables se derivan de sus definiciones.
2. **Precios siempre en USD** — La conversión a Bs se hace al cobrar con la tasa activa.
3. **PIN siempre como hash SHA-256** — Nunca persistir en texto plano.
4. **Pagos mixtos soportados** — No eliminar la flexibilidad de Pago Móvil + Efectivo + Divisa + Punto.
5. **Logs `ALERT` se cuentan contra `fruteria-alert-read-at`** — El badge rojo del header no debe duplicar lógica.
6. **Tasa activa en localStorage** — La única fuente de verdad al cobrar (no recalcular desde histórico).
7. **Servidor cero** — Cualquier feature nueva debe ser 100% client-side (offline-first).

---

_Última actualización: ver `CHANGELOG.md` para historial de cambios estructurales._
