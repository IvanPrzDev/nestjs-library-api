# Scripts del Proyecto

## Crear Usuario Admin

### create-admin-standalone.js

Script independiente para crear el usuario administrador por defecto. No requiere compilación de TypeScript ni dependencias del proyecto NestJS.

#### Uso:

```bash
# Con yarn (recomendado)
yarn create-admin

# Con npm
npm run create-admin

# Directamente con node
node scripts/create-admin-standalone.js
```

#### Variables de entorno requeridas:

- `ADMIN_EMAIL`: Email del usuario administrador
- `ADMIN_PASSWORD`: Contraseña del usuario administrador

#### Características:

- ✅ **Completamente independiente**: No depende del código NestJS
- ✅ **Sin compilación**: Ejecuta directamente con Node.js
- ✅ **Conexión directa**: Se conecta directamente a MongoDB
- ✅ **Rápido**: No necesita cargar toda la aplicación
- ✅ **Simple**: Archivo único sin dependencias complejas

#### Ejemplo de salida:

```
Admin creado: admin@example.com
```

Si el usuario ya existe:

```
Admin ya existe: admin@example.com
```
