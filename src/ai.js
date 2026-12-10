// Tutor de IA OPCIONAL y conmutable. El atlas no depende de él: si no hay proveedor configurado,
// todas las funciones esenciales (modelo 3D, fichas, búsqueda, enfermedades, estudio, cuaderno) siguen operativas.
//
// Proveedores:
//  - 'none'    : desactivado (predeterminado).
//  - 'claude'  : solo cuando el atlas se abre como artefacto dentro de claude.ai (usa window.claude, con la cuenta del usuario).
//  - 'ollama'  : servidor local de Ollama (API /api/chat). Ej.: http://localhost:11434 y un modelo descargado (p. ej. «llama3.1»).
//  - 'openai'  : cualquier servidor local compatible con la API de chat de OpenAI (/v1/chat/completions), p. ej. LM Studio o llama.cpp.
// No se guardan claves privadas en el código. Las URL y el nombre del modelo los configura el usuario en Ajustes (localStorage).

export const AI_PROVIDERS = {
  none: 'Desactivado',
  claude: 'Claude (solo dentro de claude.ai)',
  ollama: 'Ollama local',
  openai: 'Servidor local compatible con OpenAI (LM Studio, llama.cpp…)',
};

export function makeAI(getCfg) {
  let claudeFn;
  const claude = async () => {
    if (claudeFn === undefined) { try { claudeFn = window.claude?.use ? await window.claude.use('sample') : null; } catch { claudeFn = null; } }
    return claudeFn;
  };
  async function available() {
    const c = getCfg();
    if (c.provider === 'claude') return !!(await claude());
    return c.provider === 'ollama' || c.provider === 'openai';
  }
  // messages: [{role:'user'|'assistant', content}], system: texto de reglas. onText recibe el texto parcial (si el proveedor lo permite).
  async function chat(system, messages, onText) {
    const c = getCfg();
    if (c.provider === 'claude') {
      const fn = await claude(); if (!fn) throw { code: 'unavailable' };
      const msgs = [{ role: 'user', content: system }, { role: 'assistant', content: 'Entendido.' }, ...messages];
      const { text } = await fn(msgs, { cache: false, onText: ({ text }) => onText?.(text) }); return text;
    }
    if (c.provider === 'ollama') {
      const url = (c.url || 'http://localhost:11434').replace(/\/+$/, '');
      const r = await fetch(url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: c.model || 'llama3.1', stream: false, messages: [{ role: 'system', content: system }, ...messages] }) });
      if (!r.ok) throw { code: 'http', text: `El servidor de Ollama respondió ${r.status}. Comprueba la URL y que el modelo «${c.model || 'llama3.1'}» esté descargado.` };
      const j = await r.json(); const t = j?.message?.content; if (typeof t !== 'string') throw { code: 'format', text: 'Respuesta de Ollama con formato inesperado.' };
      onText?.(t); return t;
    }
    if (c.provider === 'openai') {
      const url = (c.url || 'http://localhost:1234').replace(/\/+$/, '');
      const r = await fetch(url + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: c.model || 'local-model', messages: [{ role: 'system', content: system }, ...messages], stream: false }) });
      if (!r.ok) throw { code: 'http', text: `El servidor local respondió ${r.status}. Comprueba la URL y el nombre del modelo.` };
      const j = await r.json(); const t = j?.choices?.[0]?.message?.content; if (typeof t !== 'string') throw { code: 'format', text: 'Respuesta con formato inesperado (se esperaba choices[0].message.content).' };
      onText?.(t); return t;
    }
    throw { code: 'disabled' };
  }
  return { available, chat };
}
