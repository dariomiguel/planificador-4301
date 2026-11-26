# Planificador SIV — prototipo frontend

Prototipo de aplicación web sin backend. El catálogo inicial de tareas fue transcripto del archivo `MAYO 2024 - Programa mensual SIV.ods`.

## Cómo abrirlo

1. Descomprimí la carpeta.
2. Abrí una terminal dentro de la carpeta `planificador-siv-frontend`.
3. Ejecutá:

   ```bash
   python3 -m http.server 8000
   ```

4. Abrí `http://localhost:8000` en Firefox o Chrome.

También podés usar cualquier servidor estático. No se necesita Node.js ni instalar dependencias del lado del servidor. La librería JSZip se carga desde CDN únicamente para exportar el ODS actualizado; la planificación, el seguimiento y la impresión usan JavaScript del navegador.

La primera apertura selecciona el próximo mes calendario (diciembre de 2026 en esta entrega), para que puedas preparar una planificación futura. Podés cambiar el mes desde el selector superior.

## Qué incluye

- Catálogo inicial basado en las cinco hojas del ODS: POES, BPM, APPCC, SPS y BIENESTAR ANIMAL.
- POES separado en grupos preoperacionales y operacionales.
- Todos los sectores se incluyen automáticamente en cada planificación semanal.
- Barajado aleatorio de las tareas de cada sector y distribución equilibrada entre los días disponibles de esa semana.
- De lunes a viernes por defecto; sábado opcional.
- Excepciones por feriado/parada general o por sector sin actividad.
- Reorganización de tareas pendientes cuando cambian las excepciones; conserva las tareas ya marcadas como realizadas.
- Inspección diaria, marcado de tareas y generación de PDF mediante el diálogo de impresión del navegador (elegir “Guardar como PDF”).
- Seguimiento mensual por sector, exportación CSV y almacenamiento local.
- Exportación de una copia del ODS original con celdas de cumplimiento pintadas en verde.

## Datos y privacidad

La información se guarda en `localStorage` del navegador. No se envían tareas ni registros a un servidor. Para generar una copia actualizada del ODS, en Configuración se debe seleccionar el archivo ODS original; la aplicación no modifica el archivo que ya tenés guardado.

## Alcance del primer prototipo

- El catálogo está precargado desde la planilla de mayo de 2024. La estructura de los grupos de BPM y SPS se interpretó usando los encabezados y estilos del ODS.
- La distribución semanal aplica a todos los grupos: cada tarea de un sector se programa una vez dentro de cada semana. Si una semana queda sin días disponibles para un sector, se muestra una advertencia.
- La impresión está diseñada para A4 compacto; dependiendo de la cantidad de tareas del día puede ocupar más de una página.
- En semanas cortadas por el límite del mes, las tareas se distribuyen entre los días hábiles que caen dentro de ese mes. Si queda un solo día, puede concentrar muchas tareas; la interfaz muestra una advertencia para ese caso.
- Para usar el ODS como plantilla de seguimiento, cargá el archivo original que corresponda a este catálogo. Se descarga una copia nueva con las marcas verdes.

## Archivos

- `index.html`: estructura principal.
- `styles.css`: interfaz y formato A4 de impresión.
- `app.js`: lógica de planificación, seguimiento, impresión y exportación ODS.
- `data.js`: catálogo de programas, sectores, tareas y ubicación de origen en el ODS.
