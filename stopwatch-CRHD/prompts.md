# Stopwatch — Documentación del proceso de Prompt Engineering

**Autor:** Carlos Romero Hombrebueno Domínguez (`CarlosGoodman`)
**Ejercicio:** Sesión 2 — AI4Devs Stopwatch
**Fecha:** 10 de mayo de 2026

---

## Chatbot utilizado

**Claude (claude.ai)** — modelo *Claude Opus 4.7*.

Se utilizó la interfaz web conversacional, **no un asistente de código en IDE** (Claude Code, GitHub Copilot, Cursor…), tal como exige el enunciado del ejercicio.

---

## Estrategia

Se diseñó un **único prompt** aplicando de forma explícita todas las técnicas presentadas en la Sesión 1 del master por David Camargo. El objetivo era que el modelo recibiera de partida toda la información necesaria — funcional, visual, técnica y de buenas prácticas — y entregara una solución completa en una sola iteración.

**Técnicas mínimas aplicadas:**

- **Uso del rol** → "Actúa como un desarrollador frontend senior…"
- **Añadir ejemplos** → referencia funcional a `https://www.online-stopwatch.com/`
- **Requerimientos específicos** → bloques separados de funcionales, UX/UI y técnicos
- **Dar estructura y formato** → prompt seccionado por encabezados; instrucción explícita de devolver tres bloques de código etiquetados (`index.html`, `styles.css`, `script.js`) más una sección de "Notas de diseño"

**Técnicas "bola extra" aplicadas:**

- **Añadir contexto** → contexto del master de Lidr y restricciones de despliegue (página autocontenida, sin CDNs, sin librerías externas)
- **Multimodalidad** → se adjuntó la imagen `res/stopwatch.png` como referencia visual del diseño, ahorrando descripción textual y mejorando la fidelidad del resultado
- **Buenas prácticas** → se solicitaron explícitamente principios SOLID en la arquitectura del JavaScript y OWASP básico en el manejo del DOM

El resultado fue satisfactorio en la primera iteración (cronómetro y cuenta atrás funcionales, beep generado con Web Audio API, diseño fiel a la imagen de referencia, separación SOLID en cuatro clases), por lo que **no se requirieron prompts adicionales**.

---

## Prompt utilizado

````
# Rol
Actúa como un desarrollador frontend senior con experiencia en JavaScript vanilla y en diseño de interfaces web minimalistas y funcionales. Vas a construir una pequeña aplicación web siguiendo estrictamente las especificaciones que te doy más abajo.

# Contexto del proyecto
Estoy realizando un ejercicio práctico del master de IA aplicada a desarrollo de Lidr. El repositorio base proporciona dos archivos semilla: `index.html` y `script.js`. La aplicación debe ser una página web autocontenida, sin librerías externas, frameworks ni CDNs. Solo HTML, CSS y JavaScript vanilla. Debe poder ejecutarse abriendo el `index.html` con doble clic en cualquier navegador moderno.

# Objetivo funcional
Construir una aplicación web con dos modos de funcionamiento, intercambiables por el usuario en cualquier momento:

1. Cronómetro (Stopwatch): mide el tiempo hacia adelante desde 00:00:00 con precisión de milisegundos. Permite iniciar, pausar, reanudar y resetear.
2. Cuenta atrás (Countdown): el usuario configura el tiempo inicial en horas, minutos y segundos. Al pulsar Start, el tiempo decrece hasta 00:00:00, momento en el que se reproduce un sonido de aviso generado programáticamente con la Web Audio API (sin depender de archivos externos).

# Requerimientos UX/UI
Adjunto imagen de referencia. Replica fielmente el estilo:

- Display: rectángulo grande con fondo azul muy claro (~#E8E8FF), borde negro grueso (~6px) y esquinas redondeadas. Dentro, el tiempo en formato HH:MM:SS con tipografía grande tipo serif clásico. Los milisegundos aparecen pequeños en la esquina inferior derecha (formato 000).
- Botones: dos botones grandes debajo del display, con borde negro grueso y esquinas redondeadas:
  - Start (fondo verde brillante) — arranca/pausa
  - Clear (fondo rojo brillante) — resetea a cero
- Selector de modo: dos pestañas o enlaces en la parte superior con las opciones "Cronómetro" y "Cuenta atrás". El modo activo debe quedar visualmente destacado.
- Modo cuenta atrás: cuando el modo está activo y parado, los dígitos del display deben ser editables (clic para introducir el tiempo objetivo) o alternativamente mostrar tres pequeños inputs para horas, minutos y segundos. Mantén la coherencia visual.
- Responsive: el diseño debe funcionar correctamente tanto en móvil como en escritorio.

# Requerimientos técnicos
- HTML5 semántico, con atributos aria-* donde corresponda para accesibilidad.
- CSS en archivo separado (styles.css).
- JavaScript vanilla, sin dependencias.
- Para la precisión del temporizador usa performance.now() y requestAnimationFrame en lugar de setInterval puro (evita que el tiempo se "deslice").
- Sonido de aviso generado con Web Audio API (oscillator).
- Compatibilidad con Chrome, Firefox, Safari y Edge actuales.

# Arquitectura y buenas prácticas
- Aplica principios SOLID en el JS: separa la lógica de los temporizadores (modelo) de la manipulación del DOM (vista) y los manejadores de eventos (controlador). No mezcles todo en un único bloque procedural.
- OWASP básico: si procesas input del usuario, evita innerHTML con strings sin sanitizar (usa textContent).
- Comentarios en español, breves y útiles (no comentar lo obvio, sí el "porqué" de decisiones no triviales).

# Referencia funcional
Toma como referencia de comportamiento y limpieza visual la web https://www.online-stopwatch.com/

# Formato de salida
Devuélveme la solución en tres bloques de código completos y etiquetados:

1. index.html (completo)
2. styles.css (completo)
3. script.js (completo)

Después de los tres bloques, añade una sección breve "Notas de diseño" explicando las 3-5 decisiones técnicas más relevantes.

NO uses CDNs. NO uses librerías externas. NO supongas archivos de imagen o audio externos.
````

*Adjunto en el mismo mensaje: imagen de referencia `res/stopwatch.png`.*

---

## Resultado obtenido

El chatbot generó:

- `index.html` — estructura semántica con pestañas de modo, display del tiempo, inputs de countdown y botones de control.
- `styles.css` — replicado fiel del diseño de referencia con variables CSS, responsive mediante media queries y `clamp()`, y soporte de focus visible para accesibilidad.
- `script.js` — arquitectura en cuatro clases con separación SOLID:
  - `Timer` (modelo): mide tiempo con `performance.now()` + `requestAnimationFrame`
  - `Display` (vista): pinta usando `textContent` (OWASP)
  - `Beep` (audio): genera el sonido de aviso con Web Audio API
  - `App` (controlador): conecta eventos del usuario con modelo y vista

Verificación funcional realizada en navegador: cronómetro arranca, pausa, reanuda y resetea correctamente; la cuenta atrás decrece con precisión y reproduce el beep al llegar a cero; el cambio de modo limpia el estado del temporizador anterior.
