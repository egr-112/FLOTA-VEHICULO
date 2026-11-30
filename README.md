# Gestión de Flota y Almacén

Aplicación web para controlar **vehículos (ambulancia, todoterreno, embarcación), ITV/ITB, mantenimiento, farmacia, almacén sanitario y almacén general**, con panel de administrador, perfil de almacén y perfil de usuario de solo consulta.

- **Frontend:** HTML + CSS + JavaScript sin dependencias → se publica gratis en **GitHub Pages**.
- **Base de datos:** **Google Sheets**, a través de una API hecha con **Google Apps Script**.
- **Modo demo:** si no configuras la API, la app funciona igual guardando los datos en el navegador (ideal para probarla).

---

## 1. Usuarios de prueba

| Email | Contraseña | Rol | Qué puede hacer |
|---|---|---|---|
| `elias@gmail.com` | `Admin2026!` | **Administrador** | Todo: vehículos, inventarios, almacenes, documentos, ITV, mantenimiento, usuarios y configuración |
| `almacen@prueba.com` | `Almacen2026!` | **Almacén** | Ve todo y mueve stock: entradas/salidas, revisiones y reposiciones |
| `tecnico1@prueba.com` | `Usuario2026!` | **Usuario** | Solo consulta el estado de los vehículos |
| `tecnico2@prueba.com` | `Usuario2026!` | Usuario | Solo consulta |
| `voluntario@prueba.com` | `Usuario2026!` | Usuario | Solo consulta |

> ⚠️ **Cambia la contraseña del administrador** nada más entrar (menú de usuario → *Cambiar contraseña*) y borra o desactiva los usuarios de prueba que no uses (menú *Usuarios*).

## 2. Qué incluye

| Menú | Contenido |
|---|---|
| **Panel** | Vehículos operativos, artículos bajo mínimos, caducidades, vencimientos y lista de avisos |
| **Vehículos** | Ficha (matrícula, bastidor, km/horas, características según tipo), documentación (seguros, permisos, certificados), ITV/ITB, mantenimiento e **inventario por contenedor y zona** |
| **ITV / ITB** | Situación de cada vehículo y historial de inspecciones |
| **Mantenimiento** | Trabajos pendientes / en curso / hechos, costes y próximo mantenimiento |
| **Farmacia** | Sueros, cremas y antisépticos con lote y caducidad + caducidades de toda la organización |
| **Almacén sanitario** | Fungible y equipos sanitarios (vendas, gasas, guantes, collarines, tablero espinal…) |
| **Almacén general** | Material no sanitario: cuerdas, camillas de rescate, flotadores, herramientas, logística |
| **Movimientos** | Registro de cada entrada, salida, revisión y reposición (quién, cuándo, cuánto) |
| **Usuarios** *(admin)* | Alta, edición, roles, desactivar y cambiar contraseñas |
| **Configuración** *(admin)* | Categorías de inventario, exportación a CSV, estado de la conexión |

**Datos iniciales cargados:**
- **Ambulancia A.011.4 SVB** con todo el *Parte de revisión de material sanitario* (zonas 1–10, cajones y puertas), Botiquín 1 Enfermería, Botiquín 2 Técnico, Oxigenoterapia, Mochila de procedimientos especiales y herramientas del vehículo.
- **Todoterreno TT-01** con Botiquín 1 y Botiquín 2 + herramientas.
- **Embarcación E-01** con equipo de salvamento, señales y herramientas/fondeo.
- Almacén sanitario, almacén general y farmacia con stock de ejemplo.

Matrículas, pólizas, fechas y cantidades son **de ejemplo**: cámbialas desde el panel de administrador.

**Control de stock:**
- Cada artículo tiene **dotación/mínimo** y **cantidad actual** → aviso en ámbar si faltan, en rojo si está agotado.
- Botones **− / +** para restar o sumar al momento, **⇄** para entradas/salidas con motivo.
- **Revisión**: modo para contar un vehículo o almacén entero y guardar todas las cantidades de golpe.
- **Reponer desde almacén**: completa la dotación de un vehículo (o de un solo botiquín) descontando del almacén sanitario, farmacia y almacén general los artículos con el mismo nombre. Lo que no haya en almacén aparece en una lista de *“hay que comprar”*.
- Artículos **Sí/No** (camilla, colchón de vacío, ampulario precintado…) igual que en el parte en papel.

---

## 3. Probarlo ya (modo demo)

Abre `index.html` con un servidor local, por ejemplo:

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

En modo demo los datos se guardan en el navegador. *Configuración → Restablecer datos de demo* vuelve al estado inicial.

---

## 4. Crear la base de datos en Google Sheets

1. En [Google Sheets](https://sheets.google.com) crea una hoja nueva, por ejemplo **"Flota BD"**.
2. Menú **Extensiones → Apps Script**.
3. En el editor de Apps Script:
   - Sustituye el contenido de `Código.gs` por el de **`apps-script/Code.gs`**.
   - Pulsa **+ → Secuencia de comandos** y crea **`Core`** → pega el contenido de **`apps-script/Core.gs`**.
   - Crea otra llamada **`Seed`** → pega **`apps-script/Seed.gs`**.
   - (Opcional) ⚙️ *Configuración del proyecto* → marca *Mostrar el archivo de manifiesto "appsscript.json"* y pega **`apps-script/appsscript.json`** (zona horaria Europe/Madrid).
4. Arriba, elige la función **`setup`** y pulsa **Ejecutar**. Autoriza los permisos (es tu propia cuenta: *Configuración avanzada → Ir a … (no seguro) → Permitir*).
   Se crean las pestañas `Usuarios`, `Vehiculos`, `Documentos`, `ITV`, `Mantenimiento`, `Inventario`, `Movimientos` y `Categorias` con todos los datos.
5. **Implementar → Nueva implementación** → tipo **Aplicación web**:
   - *Ejecutar como:* **Yo**
   - *Quién tiene acceso:* **Cualquier usuario**
6. Copia la **URL de la aplicación web** (termina en `/exec`) y pégala en **`js/config.js`**:

```js
API_URL: 'https://script.google.com/macros/s/XXXXXXXX/exec',
```

> Si modificas el código de Apps Script después, ve a **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión** para que se apliquen los cambios (la URL no cambia).

En la hoja aparece el menú **Flota** con *Inicializar base de datos* y *Restablecer contraseña admin* (vuelve a poner `Admin2026!` a elias@gmail.com si se olvida).

---

## 5. Subir a GitHub y publicar con GitHub Pages

**Opción A – desde la web (sin instalar nada):**
1. En GitHub: **New repository** → nombre p. ej. `gestion-flota` → *Create*.
2. **Add file → Upload files** → arrastra **todo el contenido** de esta carpeta (no la carpeta en sí) → *Commit changes*.
3. **Settings → Pages** → *Source: Deploy from a branch* → *Branch:* `main` / `(root)` → *Save*.
4. En 1–2 minutos estará en `https://TU-USUARIO.github.io/gestion-flota/`.

**Opción B – con git:**
```bash
git remote add origin https://github.com/TU-USUARIO/gestion-flota.git
git branch -M main
git push -u origin main
```
(El repositorio ya viene inicializado con un primer commit.)

---

## 6. Seguridad

- Las contraseñas se guardan **cifradas (SHA-256 con sal)** en la hoja, nunca en claro.
- Las sesiones caducan a las 6 horas.
- Los permisos se comprueban **en el servidor** (Apps Script), no solo en la pantalla: un usuario de solo consulta no puede modificar nada aunque manipule la página.
- La hoja de Google es solo tuya; la app accede a ella a través del script. **No compartas la hoja** con quien no deba ver los datos.
- Si el repositorio es público, la URL de la API será visible, pero sin usuario y contraseña no da acceso a nada.

---

## 7. Personalizar

- **Nombre y organización:** `js/config.js` (`NOMBRE_APP`, `NOMBRE_ORGANIZACION`).
- **Días de aviso** de vencimientos y caducidades: `js/config.js`.
- **Logo:** sustituye `img/logo.svg` (y `img/favicon.svg`). El uso del emblema y logotipo oficiales de Cruz Roja requiere autorización de la organización.
- **Colores:** variables al principio de `css/styles.css`.
- **Tipos de vehículo y sus campos:** objeto `TIPOS` en `js/app.js`.

## Estructura

```
index.html              Página única de la aplicación
css/styles.css          Estilos (rojo/blanco)
js/config.js            ← URL de la API y ajustes
js/app.js               Interfaz
js/api.js               Conexión (Apps Script o modo demo)
js/core.js              Lógica y permisos (compartida con Apps Script)
js/seed.js              Datos iniciales
apps-script/            Código para pegar en Google Apps Script
tools/build_seed.py     Generador de los datos iniciales
```

> `js/core.js` y `apps-script/Core.gs` son el mismo archivo; `js/seed.js` y `apps-script/Seed.gs` también. Si cambias uno, copia el otro.
