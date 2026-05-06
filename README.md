# 🦦 Huillin

![Huillin Logo](assets/Nutria.png)

**Huillin** es una app de escritorio para Windows que captura secciones de pantalla, ventanas o pantalla completa y extrae texto de las imágenes con OCR. Como Recortes de Windows, pero con superpoderes. Sin internet, sin límites, sin suscripciones.

> Huillin es la nutria chilena que se desliza libre entre funciones que antes eran de pago.

---

## 📸 Vista Previa

<p align="center">
  <img src="assets/view.png" alt="Huillin Interface Preview" width="480px" style="border-radius: 15px; border: 1px solid #1e293b; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3);">
</p>

---

## ✨ Características

- **Captura por región:** Oscurece la pantalla y arrastra para recortar.
- **Pantalla completa:** Captura el monitor donde está el cursor.
- **Captura de ventana:** Lista las ventanas abiertas para elegir cuál capturar.
- **Copiar imagen:** Copia la captura al portapapeles con un clic.
- **Extraer texto (OCR):** Lee el texto de cualquier imagen en español e inglés.
- **Copiar texto:** Copia el texto extraído al portapapeles.
- **Bandeja del sistema:** Minimiza a la bandeja, siempre lista para capturar.
- **Interfaz minimalista:** Toolbar con iconos, sin texto innecesario.

---

## 🛠️ Stack Tecnológico

- **Electron** — App de escritorio
- **React + Vite** — Interfaz
- **Tesseract.js** — OCR (reconocimiento óptico de caracteres)
- **desktopCapturer** — Captura nativa de pantalla

---

## 🚀 Desarrollo

```bash
npm install
npm run dev
```

## 📦 Build

```bash
npm run build:electron
```

El portable queda en `release/Huillin 1.0.0.exe`.

---

## 🎯 Modos de Captura

| Modo | Icono | Descripción |
|------|-------|-------------|
| Región | ⬒ | Arrastra para seleccionar un área |
| Pantalla | ⊡ | Captura el monitor completo |
| Ventana | ❐ | Elige una ventana abierta |

---

## 🔤 OCR

Huillin usa **Tesseract.js** para extraer texto de las capturas. Soporta:

- 🇪🇸 Español
- 🇬🇧 Inglés

El texto extraído se puede copiar al portapapeles o visualizar sobre la imagen.

---

## 📂 Estructura

```text
├── electron/
│   ├── main.cjs         # Proceso principal Electron
│   ├── preload.cjs      # Bridge seguro renderer ↔ main
│   ├── capture.html     # Overlay de selección de región
│   ├── capture.css      # Estilos del overlay
│   ├── capture.js       # Lógica de selección con mouse
│   ├── icon-build.ico   # Icono del ejecutable
│   └── Nutria.png       # Icono PNG para UI
├── src/
│   ├── App.jsx          # Interfaz principal
│   ├── index.css        # Estilos
│   └── main.jsx         # Entry point React
├── build.cjs            # Script de build con inyección de icono
└── README.md
```

---

## 👤 Autor

Desarrollado con ❤️ en Chile por **CoipoNorte**.
> "Un poquito del sur en el norte de Chile"

---

## 📄 Licencia

Uso privado. CoipoNorte © 2026.
