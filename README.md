# 🏷️ Etiquetator

Generador de etiquetas de envío a partir de archivos CSV/Excel. Permite crear etiquetas personalizadas con shortcodes, añadir logo como marca de agua, y generar páginas A4 listas para imprimir.

![React](https://img.shields.io/badge/React-18-blue) ![Electron](https://img.shields.io/badge/Electron-28-blueviolet) ![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4)

## ✨ Características

- 📁 **Importar CSV/Excel** - Arrastra y suelta tus archivos de datos
- 🔗 **Mapeo de columnas** - Asigna columnas a shortcodes como `{destinatario}`, `{direccion}`, etc.
- 📐 **Tamaño personalizable** - Define ancho, alto y márgenes en mm
- 🖼️ **Logo/Marca de agua** - Añade tu logo con transparencia ajustable
- 📄 **Vista previa A4** - Visualiza cómo quedarán las etiquetas antes de imprimir
- 🖨️ **Impresión directa** - Imprime en una o múltiples hojas A4
- 💻 **Multiplataforma** - Funciona como web o aplicación de escritorio (Electron)

---

## 🚀 Instalación

```bash
# Clonar repositorio
git clone https://github.com/TU_USUARIO/etiquetator.git
cd etiquetator

# Instalar dependencias
npm install
```

---

## 🌐 Modo Web (React + Vite)

### Desarrollo
```bash
npm run dev
```
Abre http://localhost:5173 en tu navegador.

### Producción
```bash
npm run build
npm run preview
```

Los archivos generados estarán en la carpeta `dist/`.

---

## 🖥️ Modo Escritorio (Electron)

### Desarrollo
```bash
npm run electron:dev
```

### Compilar ejecutable (.exe)
```bash
npm run electron:build
```

El ejecutable se generará en:
- **Portable**: `release/win-unpacked/Etiquetator.exe`
- **Instalador**: `release/Etiquetator-Setup-X.X.X.exe`

---

## 📋 Shortcodes disponibles

| Shortcode | Descripción |
|-----------|-------------|
| `{destinatario}` | Nombre del destinatario |
| `{direccion}` | Dirección de envío |
| `{c_postal}` | Código postal |
| `{ciudad}` | Ciudad |
| `{provincia}` | Provincia/Estado |
| `{pais}` | País |
| `{telefono}` | Teléfono de contacto |
| `{email}` | Correo electrónico |
| `{referencia}` | Número de referencia |
| `{remitente}` | Nombre del remitente |

## Instalación

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

## Uso

1. **Subir archivo**: Arrastra o selecciona tu CSV/Excel con los datos de envío
2. **Mapear columnas**: Asigna cada columna del archivo a un shortcode
3. **Configurar etiquetas**: 
   - Define el tamaño en mm
   - Edita la plantilla usando los shortcodes
   - Añade logo/marca de agua (opcional)
   - Ajusta márgenes y separación
4. **Imprimir**: Revisa la vista previa y usa el botón Imprimir

---

## 📄 Ejemplo de archivo CSV

```csv
nombre,calle,cp,localidad,prov,pais,tel
Juan García,Calle Mayor 123,28001,Madrid,Madrid,España,612345678
María López,Av. Diagonal 456,08006,Barcelona,Barcelona,España,698765432
```

---

## ⚙️ Configuración por defecto

| Parámetro | Valor |
|-----------|-------|
| Tamaño de etiqueta | 70mm × 35mm |
| Márgenes | 10mm |
| Separación | 5mm |
| Tamaño de fuente | 10pt |
| Transparencia logo | 20% |

---

## 📦 Tecnologías

- **React 18** - Interfaz de usuario
- **Vite** - Bundler ultrarrápido
- **TailwindCSS** - Estilos
- **PapaParse** - Parseo de CSV
- **XLSX (SheetJS)** - Lectura de Excel
- **Electron** - Aplicación de escritorio

---

## 📄 Licencia

MIT © 2024
