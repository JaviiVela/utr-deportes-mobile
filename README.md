# UTR | Deportes — Aplicación Móvil de Préstamo de Material Deportivo

Aplicación móvil nativa para Android desarrollada en **React Native + Expo** para la gestión, solicitud y devolución de equipamiento deportivo en el campus de la **Universidad Tecnológica El Retoño (UTR)**.

La aplicación mantiene paridad funcional con la plataforma web, incorporando almacenamiento cifrado de credenciales en dispositivo, navegación adaptativa con soporte _Safe Area_ y segregación estricta de privilegios mediante **Control de Acceso Basado en Roles (RBAC)**.

---

## Características Principales y Segregación de Roles (RBAC)

La navegación se bifurca automáticamente al autenticar la sesión para garantizar el principio de separación de funciones:

### Perfil Estudiante (`USER`)

- **Catálogo Deportivo Interactivo:** Consulta de artículos en tiempo real con disponibilidad, estado físico (`NUEVO`, `BUENO`, `DESGASTADO`), búsqueda por código o nombre y filtros por disciplina.
- **Solicitud de Préstamos:** Modal nativo para registrar solicitudes indicando cantidad y cancha o actividad, generando un folio de seguimiento inmediato.
- **Mis Préstamos:** Visualización separada de préstamos activos y devoluciones históricas con gesto _Pull-to-Refresh_.

### Perfil Coordinación Deportiva (`ADMIN`)

- **Gestión de Inventario (CRUD):** Alta y edición de artículos deportivos mediante modal nativo.
- **Recepción de Material:** Registro de devoluciones de préstamos activos validando el estado físico de entrega (`BUENO` o `DAÑADO`) y observaciones técnicas que reintegran el inventario automáticamente.
- **Gestión de Usuarios:** Búsqueda por nombre o matrícula, cambio de permisos (`USER` / `ADMIN`) y baja de cuentas con confirmación nativa (`Alert`) y bloqueo contra auto-eliminación.

### Seguridad y Persistencia Nativa

- **Almacenamiento Cifrado:** Persistencia del token JWT y datos de sesión en el almacén seguro del sistema operativo mediante **`expo-secure-store`**.
- **Interceptores HTTP (Axios):** Inyección automática de credenciales institucionales (`Bearer` + token de aplicación) y cierre de sesión automático ante respuestas **`401 Unauthorized`**.
- **Protección de Vistas:** Pantalla dedicada **`403 Acceso Restringido`** ante intentos de acceso sin privilegios suficientes.

---

## Stack Tecnológico

- **Framework Móvil:** React Native + Expo SDK
- **Navegación:** React Navigation (Native Stack Navigator + Bottom Tab Navigator)
- **Almacenamiento Seguro:** `expo-secure-store`
- **Cliente HTTP:** Axios (con interceptores de petición y respuesta)
- **Interfaz e Iconografía:** `react-native-svg` (iconos personalizados por disciplina y placeholder neutro para nuevos registros) y `react-native-safe-area-context`
- **Control de Versiones:** GitFlow (`main`, `develop`, `feature/*`, `fix/*`, `docs/*`)

---

## Estructura del Proyecto

```text
utr-deportes-mobile/
├── assets/               # Icono institucional UTR (icon.png, adaptive-icon.png)
├── src/
│   ├── components/       # AppHeader y SportItemIcon (iconografía SVG dinámica)
│   ├── context/          # AuthContext (gestión de sesión con SecureStore)
│   ├── navigation/       # AppNavigator (bifurcación de rutas por rol USER / ADMIN)
│   ├── screens/          # Login, Register, Inventory, MyLoans, AdminPanel y Forbidden
│   ├── services/         # Configuración de instancia Axios e interceptores
│   └── utils/            # Paleta institucional UTR (theme.js)
├── App.js                # Punto de entrada principal con SafeAreaProvider
├── app.json              # Configuración de Expo, iconos y paquete Android (com.utr.deportes)
└── package.json
```
