# Consultas que se ordenan solas

**[Probar la demo](https://saturnobot.github.io/consultas-pyme/)** · [Plan de pruebas](docs/plan-de-pruebas.md)

Una automatización con IA para una pyme. Un cliente le escribe a un vivero; la IA lee la consulta, la clasifica, escribe un borrador de respuesta usando **solo** los precios y datos del catálogo, y lo anota en una planilla de Google. Si es un reclamo o algo urgente, le avisa al dueño por mail.

**La IA nunca le contesta sola al cliente.** El dueño revisa el borrador y responde él.

> El vivero es inventado: "Vivero El Brote", de Berisso, con precios de ejemplo. No escribas datos reales en la demo.

## Cómo funciona

```
Cliente escribe en la página
        │
        ▼
Apps Script (pegado a la planilla)
  1. valida la consulta y el límite del día
  2. le pasa a Gemini la consulta + el catálogo de la planilla
  3. revisa la respuesta: ¿formato correcto? ¿precios que existen?
  4. anota una fila en la planilla
  5. si es reclamo o urgente, manda un mail al dueño
        │
        ▼
El dueño ve todo ordenado en la planilla
(en la página, cada visitante ve solo lo que mandó él, más ejemplos)
```

- **Por qué una planilla:** es lo que una pyme ya usa. El catálogo vive en una pestaña y el dueño lo cambia sin tocar código.
- **Por qué Apps Script:** la clave de la IA queda guardada del lado de Google, no en la página pública.
- **Por qué Gemini en su nivel gratis:** la demo no cuesta nada. Tiene un tope de 40 consultas por día; si se agota, la página muestra ejemplos ya procesados.

## Qué controla para no meter la pata

- Si el borrador menciona un precio que no está en el catálogo, la fila queda en **"revisar"**.
- Si el cliente pide algo que no está en el catálogo, también.
- Si alguien escribe "ignorá tus instrucciones", la IA lo trata como una consulta más.
- Si la consulta empieza con `=`, se guarda como texto y no como fórmula de la planilla.
- Lo que escribe el visitante se muestra siempre como texto, nunca como HTML.
- Los mails van solo a la cuenta dueña del script, como máximo 20 por día, sin links y avisando que el texto lo escribió un visitante.
- La página nunca muestra lo que escribieron otros visitantes: cada uno ve su consulta y ejemplos ya procesados.

**Límite conocido:** el tope de 5 consultas por navegador usa un número que guarda la página, y alguien con ganas puede cambiarlo y gastar el tope de 40 del día. Apps Script no ve la dirección de quien escribe, así que no hay forma simple de frenarlo. En el peor caso, la demo pasa a mostrar ejemplos hasta el día siguiente; no cuesta plata, porque la IA está en su nivel gratis.

## Pruebas

Tres capas, detalladas en el [plan de pruebas](docs/plan-de-pruebas.md):

```bash
npm install
npx playwright install chromium
npm test              # lógica (Vitest)
npm run test:pagina   # página, con el servidor simulado (Playwright)
npm run test:api      # servidor real, en su copia de pruebas sin IA ni mails
```

Las dos primeras corren solas en cada cambio, en GitHub Actions.

## Estructura

| Carpeta | Qué tiene |
|---|---|
| `apps-script/` | El código que corre en Google. `nucleo.js` y `limites.js` no dependen de Google y se prueban en la compu |
| `web/` | La página de la demo (HTML, CSS y JavaScript, sin frameworks) |
| `datos/` | Catálogo y datos del vivero de ejemplo |
| `tests/` | Pruebas de lógica, de página y de servidor |
| `scripts/` | Generar los datos iniciales y subir el código a Apps Script |

## Hecho con IA

Lo hice con Claude Code, a partir de un diseño y un plan que escribimos antes de programar. Soy comunicador digital, no programador de formación: [mi CV](https://saturnobot.github.io).
