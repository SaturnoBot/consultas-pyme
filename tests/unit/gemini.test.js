import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { cuerpoParaGemini, extraerTextoGemini, respuestaDePrueba, GEMINI_MODELO_DEFECTO } = require('../../apps-script/gemini.js');

describe('cuerpoParaGemini', () => {
  const pedido = { systemInstruction: 'reglas', contenido: 'consulta', esquema: { type: 'object' } };
  it('no guarda la consulta en Google y pide JSON con esquema', () => {
    expect(cuerpoParaGemini(pedido)).toEqual({
      model: GEMINI_MODELO_DEFECTO, system_instruction: 'reglas', input: 'consulta', store: false,
      response_format: { type: 'text', mime_type: 'application/json', schema: { type: 'object' } },
    });
  });
  it('usa el modelo de la propiedad si hay', () => {
    expect(cuerpoParaGemini(pedido, 'otro-modelo').model).toBe('otro-modelo');
  });
});

describe('extraerTextoGemini', () => {
  it('lee output_text', () => expect(extraerTextoGemini({ output_text: '{"a":1}' })).toBe('{"a":1}'));
  it('lee el último text dentro de outputs', () => {
    expect(extraerTextoGemini({ outputs: [{ type: 'thought', text: 'pensando' }, { type: 'text', text: '{"a":1}' }] })).toBe('{"a":1}');
  });
  it('lee la forma vieja de generateContent', () => {
    expect(extraerTextoGemini({ candidates: [{ content: { parts: [{ text: '{"a":1}' }] } }] })).toBe('{"a":1}');
  });
  it('nada o basura devuelve vacío', () => {
    expect(extraerTextoGemini(null)).toBe('');
    expect(extraerTextoGemini({ outputs: [] })).toBe('');
  });
});

describe('respuestaDePrueba', () => {
  it('reclamo', () => expect(JSON.parse(respuestaDePrueba('La maceta llegó rota')).categoria).toBe('reclamo'));
  it('envío', () => expect(JSON.parse(respuestaDePrueba('¿Hacen envíos?')).categoria).toBe('envio'));
  it('por defecto precio', () => expect(JSON.parse(respuestaDePrueba('¿Tienen albahaca?')).categoria).toBe('precio_stock'));
});
