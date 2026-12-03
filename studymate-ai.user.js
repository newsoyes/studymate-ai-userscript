// ==UserScript==
// @name         StudyMate AI — ผู้ช่วยสรุปบทเรียนและติวสอบ (NEWSOYES)
// @namespace    https://github.com/newsoyes/studymate-ai-userscript
// @version      1.0.0
// @description  ผู้ช่วยเรียนอัจฉริยะบนเบราว์เซอร์ สรุปบทความ อธิบายคำศัพท์ยาก สร้างแฟลชการ์ดพลิกได้ และสร้างข้อสอบซ้อมมือด้วย Gemini / Groq API (เพื่อการเรียนรู้และทบทวนด้วยตนเอง)
// @author       Chatchai Yaimak (NEWSOYES)
// @license      MIT
// @match        *://*/*
// @exclude      *://accounts.google.com/*
// @exclude      *://*.bank*/*
// @icon         data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🧠</text></svg>
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      generativelanguage.googleapis.com
// @connect      api.groq.com
// @downloadURL  https://raw.githubusercontent.com/newsoyes/studymate-ai-userscript/main/studymate-ai.user.js
// @updateURL    https://raw.githubusercontent.com/newsoyes/studymate-ai-userscript/main/studymate-ai.user.js
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // ป้องกันการรันซ้ำใน iframe หรือโหลดซ้ำ
  if (window.top !== window.self) return;
  if (document.getElementById('studymate-ai-root')) return;

  // =========================================================================
  // 1. ค่าตั้งต้นและโครงสร้างข้อมูล (Configuration & Storage)
  // =========================================================================
  const STORAGE_KEY = 'studymate_ai_config_v1';

  const DEFAULT_CONFIG = {
    provider: 'gemini', // 'gemini' | 'groq'
    geminiKey: '',
    geminiModel: 'gemini-2.5-flash',
    groqKey: '',
    groqModel: 'llama-3.3-70b-versatile',
    selectionPill: true,
    outputLang: 'th', // 'th' | 'th-en'
  };

  const MODELS = {
    gemini: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (แนะนำ • เร็วและแม่นยำ)' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (เสถียร • โควต้าฟรีสูง)' },
    ],
    groq: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (แนะนำ • ฉลาดและเร็วมาก)' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (ประมวลผลไวสุด)' },
    ],
  };

  function loadConfig() {
    try {
      const raw = typeof GM_getValue === 'function'
        ? GM_getValue(STORAGE_KEY, null)
        : localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_CONFIG };
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return { ...DEFAULT_CONFIG, ...parsed };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(cfg) {
    const serialized = JSON.stringify(cfg);
    if (typeof GM_setValue === 'function') {
      GM_setValue(STORAGE_KEY, serialized);
    } else {
      localStorage.setItem(STORAGE_KEY, serialized);
    }
  }

  let config = loadConfig();

  // =========================================================================
  // 2. เครื่องมือดึงเนื้อหาและแปลงผลลัพธ์ (Utilities & Parsers)
  // =========================================================================
  function getSelectedText() {
    const sel = window.getSelection();
    return sel ? sel.toString().trim() : '';
  }

  function extractPageContent(maxChars = 12000) {
    const candidates = [
      document.querySelector('article'),
      document.querySelector('main'),
      document.querySelector('[role="main"]'),
      document.querySelector('.content, .post-content, .article-content, #content'),
      document.body,
    ].filter(Boolean);

    let bestText = '';
    for (const el of candidates) {
      const clone = el.cloneNode(true);
      clone
        .querySelectorAll('script, style, noscript, nav, footer, aside, iframe, svg, #studymate-ai-root')
        .forEach((n) => n.remove());
      const cleaned = (clone.innerText || clone.textContent || '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (cleaned.length > bestText.length) {
        bestText = cleaned;
      }
      if (bestText.length >= 400) break;
    }

    const title = document.title ? `หัวข้อหน้าเว็บ: ${document.title}\n\n` : '';
    const full = `${title}${bestText}`;
    return full.length > maxChars ? `${full.slice(0, maxChars)}\n\n[...ตัดข้อความบางส่วนเนื่องจากยาวเกินกำหนด...]` : full;
  }

  function extractJsonBlock(text) {
    if (!text) return null;
    const cleaned = text.trim();

    // 1) ลองหาจาก code fence ```json ... ```
    const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {
        // ไปลองวิธีถัดไป
      }
    }

    // 2) ลอง parse ตรงๆ
    try {
      return JSON.parse(cleaned);
    } catch {
      // ไปลองตัดช่วง [ ... ] หรือ { ... }
    }

    const arrStart = cleaned.indexOf('[');
    const arrEnd = cleaned.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      try {
        return JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
      } catch {
        // ลอง object
      }
    }

    const objStart = cleaned.indexOf('{');
    const objEnd = cleaned.lastIndexOf('}');
    if (objStart !== -1 && objEnd > objStart) {
      try {
        return JSON.parse(cleaned.slice(objStart, objEnd + 1));
      } catch {
        return null;
      }
    }
    return null;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderSimpleMarkdown(md) {
    const safe = escapeHtml(md);
    const lines = safe.split('\n');
    const out = [];
    let inList = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          out.push('</ul>');
          inList = false;
        }
        continue;
      }

      const inlineFmt = (s) =>
        s
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/`([^`]+)`/g, '<code>$1</code>');

      if (line.startsWith('### ')) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h4>${inlineFmt(line.slice(4))}</h4>`);
      } else if (line.startsWith('## ')) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h3>${inlineFmt(line.slice(3))}</h3>`);
      } else if (line.startsWith('# ')) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h3>${inlineFmt(line.slice(2))}</h3>`);
      } else if (/^[-*•]\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${inlineFmt(line.replace(/^[-*•]\s+/, ''))}</li>`);
      } else if (/^\d+\.\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${inlineFmt(line)}</li>`);
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<p>${inlineFmt(line)}</p>`);
      }
    }
    if (inList) out.push('</ul>');
    return out.join('');
  }

  // =========================================================================
  // 3. ระบบเรียก AI API (Google Gemini & Groq Cloud)
  // =========================================================================
  function gmPostJson(url, headers, bodyObj) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: 'POST',
          url,
          headers: { 'Content-Type': 'application/json', ...headers },
          data: JSON.stringify(bodyObj),
          timeout: 45000,
          onload: (res) => {
            try {
              const json = JSON.parse(res.responseText || '{}');
              if (res.status >= 200 && res.status < 300) {
                resolve(json);
              } else {
                const msg = json?.error?.message || `HTTP ${res.status}`;
                reject(new Error(`API Error (${res.status}): ${msg}`));
              }
            } catch {
              reject(new Error(`ไม่สามารถอ่านคำตอบจาก API ได้ (HTTP ${res.status})`));
            }
          },
          onerror: () => reject(new Error('เชื่อมต่อ API ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตหรือสิทธิ์ @connect')),
          ontimeout: () => reject(new Error('หมดเวลาการเชื่อมต่อ API (Timeout) กรุณาลองใหม่อีกครั้ง')),
        });
      } else {
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify(bodyObj),
        })
          .then(async (res) => {
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json?.error?.message || `HTTP ${res.status}`);
            return json;
          })
          .then(resolve)
          .catch(reject);
      }
    });
  }

  async function callAI(systemPrompt, userPrompt) {
    if (config.provider === 'gemini') {
      const apiKey = (config.geminiKey || '').trim();
      if (!apiKey) {
        throw new Error('ยังไม่ได้ใส่ Gemini API Key — กรุณาไปที่แท็บ "⚙️ ตั้งค่า" เพื่อใส่คีย์ฟรีจาก Google AI Studio');
      }
      const model = config.geminiModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const data = await gmPostJson(url, {}, {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
      });
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim();
      if (!text) throw new Error('Gemini ไม่ได้ส่งข้อความตอบกลับมา กรุณาลองใหม่');
      return text;
    }

    // Groq (OpenAI-compatible)
    const apiKey = (config.groqKey || '').trim();
    if (!apiKey) {
      throw new Error('ยังไม่ได้ใส่ Groq API Key — กรุณาไปที่แท็บ "⚙️ ตั้งค่า" เพื่อใส่คีย์ฟรีจาก Groq Console');
    }
    const model = config.groqModel || 'llama-3.3-70b-versatile';
    const data = await gmPostJson(
      'https://api.groq.com/openai/v1/chat/completions',
      { Authorization: `Bearer ${apiKey}` },
      {
        model,
        temperature: 0.4,
        max_tokens: 2048,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }
    );
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('Groq ไม่ได้ส่งข้อความตอบกลับมา กรุณาลองใหม่');
    return text;
  }

  function buildPrompts(mode, sourceText) {
    const langInstruction = config.outputLang === 'th-en'
      ? 'ตอบเป็นภาษาไทยเป็นหลัก พร้อมวงเล็บศัพท์เทคนิคภาษาอังกฤษที่สำคัญ'
      : 'ตอบเป็นภาษาไทยที่อ่านง่าย เป็นธรรมชาติ และกระชับชัดเจน';

    if (mode === 'summary') {
      return {
        system: `คุณคือ StudyMate AI ติวเตอร์ผู้ช่วยสรุปบทเรียน ${langInstruction}`,
        user: `ช่วยสรุปเนื้อหาต่อไปนี้ให้เข้าใจง่ายสำหรับการอ่านทบทวน โดยจัดโครงสร้างดังนี้:
## สรุปภาพรวม (3 บรรทัด)
## ประเด็นสำคัญที่ต้องรู้
- (ข้อละ 1-2 บรรทัด พร้อมเน้นคำสำคัญด้วย **ตัวหนา**)
## คำศัพท์ / แนวคิดหลัก

เนื้อหาต้นฉบับ:
${sourceText}`,
      };
    }

    if (mode === 'explain') {
      return {
        system: `คุณคือ StudyMate AI ติวเตอร์ที่อธิบายเรื่องยากให้กลายเป็นเรื่องง่าย (สไตล์ ELI5) ${langInstruction}`,
        user: `ช่วยอธิบายเนื้อหาหรือคำศัพท์ต่อไปนี้ให้มือใหม่เข้าใจได้ทันที โดยแบ่งเป็น:
## ความหมายแบบเข้าใจง่าย
## ตัวอย่างเปรียบเทียบในชีวิตจริง
## จุดที่คนมักเข้าใจผิด / ข้อควรจำ

เนื้อหาที่ต้องการให้อธิบาย:
${sourceText}`,
      };
    }

    if (mode === 'flashcards') {
      return {
        system: `คุณคือ StudyMate AI ผู้สร้างแฟลชการ์ดสำหรับทบทวนความรู้ ${langInstruction} ตอบกลับเป็น JSON Array เท่านั้น ห้ามมีข้อความอื่นนอก JSON`,
        user: `สร้างแฟลชการ์ดทบทวนความจำจำนวน 5 ใบ จากเนื้อหาต่อไปนี้ โดยคืนค่าเป็น JSON Array รูปแบบนี้เท่านั้น:
[
  {"front": "คำถามหรือคำศัพท์สั้นๆ", "back": "คำตอบหรือคำอธิบายกระชับเข้าใจง่าย"}
]

เนื้อหาต้นฉบับ:
${sourceText}`,
      };
    }

    // quiz
    return {
      system: `คุณคือ StudyMate AI ผู้สร้างแบบฝึกหัดซ้อมมือเพื่อทบทวนบทเรียนด้วยตนเอง ${langInstruction} ตอบกลับเป็น JSON Array เท่านั้น ห้ามมีข้อความอื่นนอก JSON`,
      user: `สร้างข้อสอบซ้อมมือแบบปรนัย 4 ตัวเลือก จำนวน 4 ข้อ จากเนื้อหาต่อไปนี้ เพื่อให้ผู้เรียนทดสอบความเข้าใจด้วยตนเอง คืนค่าเป็น JSON Array รูปแบบนี้เท่านั้น:
[
  {
    "question": "โจทย์คำถาม",
    "choices": ["ตัวเลือก ก", "ตัวเลือก ข", "ตัวเลือก ค", "ตัวเลือก ง"],
    "answerIndex": 0,
    "explanation": "อธิบายเหตุผลสั้นๆ ว่าทำไมคำตอบนี้จึงถูกต้อง"
  }
]

เนื้อหาต้นฉบับ:
${sourceText}`,
    };
  }

  // =========================================================================
  // 4. สร้างส่วนติดต่อผู้ใช้ใน Shadow DOM (Glassmorphism Floating UI)
  // =========================================================================
  const host = document.createElement('div');
  host.id = 'studymate-ai-root';
  host.style.cssText = 'position:fixed;z-index:2147483646;top:0;left:0;width:0;height:0;';
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  const STYLE = `
    :host {
      --bg: rgba(15, 23, 42, 0.94);
      --card: rgba(30, 41, 59, 0.86);
      --border: rgba(148, 163, 184, 0.22);
      --accent: #38bdf8;
      --accent2: #818cf8;
      --green: #34d399;
      --red: #fb7185;
      --text: #f1f5f9;
      --muted: #94a3b8;
      font-family: 'Segoe UI', 'Noto Sans Thai', system-ui, -apple-system, sans-serif;
      color: var(--text);
    }
    * { box-sizing: border-box; }

    .fab {
      position: fixed;
      right: 22px;
      bottom: 22px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: 1.5px solid rgba(56, 189, 248, 0.55);
      background: linear-gradient(135deg, #0ea5e9, #6366f1);
      color: #fff;
      font-size: 26px;
      cursor: pointer;
      box-shadow: 0 10px 30px rgba(14, 165, 233, 0.42);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .fab:hover {
      transform: translateY(-2px) scale(1.06);
      box-shadow: 0 14px 36px rgba(99, 102, 241, 0.55);
    }

    .sel-pill {
      position: fixed;
      display: none;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid rgba(56, 189, 248, 0.5);
      background: rgba(15, 23, 42, 0.95);
      color: #f8fafc;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(10px);
    }
    .sel-pill:hover { background: #0ea5e9; color: #0f172a; }

    .panel {
      position: fixed;
      right: 22px;
      bottom: 88px;
      width: 410px;
      max-width: calc(100vw - 24px);
      max-height: min(650px, calc(100vh - 110px));
      display: none;
      flex-direction: column;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 18px;
      box-shadow: 0 24px 60px rgba(2, 6, 23, 0.65);
      backdrop-filter: blur(16px);
      overflow: hidden;
    }
    .panel.open { display: flex; }

    .header {
      padding: 13px 16px;
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.22), rgba(99, 102, 241, 0.22));
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: move;
      user-select: none;
    }
    .brand { display: flex; align-items: center; gap: 9px; }
    .brand-title { font-size: 14.5px; font-weight: 700; letter-spacing: 0.2px; }
    .brand-sub { font-size: 11px; color: var(--muted); }
    .hbtn-row { display: flex; gap: 6px; }
    .icon-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid var(--border);
      color: var(--text);
      width: 28px;
      height: 28px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .icon-btn:hover { background: rgba(56, 189, 248, 0.22); }

    .tabs {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 4px;
      padding: 8px 10px;
      border-bottom: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.55);
    }
    .tab {
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      padding: 7px 4px;
      border-radius: 10px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
      text-align: center;
    }
    .tab:hover { color: var(--text); background: rgba(255, 255, 255, 0.06); }
    .tab.active {
      color: #fff;
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.35), rgba(99, 102, 241, 0.35));
      border-color: rgba(56, 189, 248, 0.45);
    }

    .body {
      padding: 14px;
      overflow-y: auto;
      flex: 1;
      font-size: 13.5px;
      line-height: 1.65;
    }
    .body::-webkit-scrollbar { width: 6px; }
    .body::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.3); border-radius: 99px; }

    .source-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      margin-bottom: 10px;
      border-radius: 10px;
      background: var(--card);
      border: 1px solid var(--border);
      font-size: 12px;
      color: var(--muted);
    }
    .source-badge {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      background: rgba(56, 189, 248, 0.18);
      color: var(--accent);
    }

    .btn-primary {
      width: 100%;
      padding: 10px 14px;
      border: none;
      border-radius: 11px;
      background: linear-gradient(135deg, #0ea5e9, #6366f1);
      color: #fff;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      transition: opacity 0.15s, transform 0.15s;
    }
    .btn-primary:hover { opacity: 0.93; }
    .btn-primary:disabled { opacity: 0.5; cursor: wait; }

    .btn-row {
      display: flex;
      gap: 8px;
      margin-top: 10px;
    }
    .btn-secondary {
      flex: 1;
      padding: 7px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--text);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-secondary:hover { border-color: var(--accent); color: var(--accent); }

    .output {
      margin-top: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--card);
      border: 1px solid var(--border);
    }
    .output h3 { margin: 10px 0 6px; font-size: 14.5px; color: var(--accent); }
    .output h3:first-child { margin-top: 0; }
    .output h4 { margin: 8px 0 4px; font-size: 13.5px; color: #c4b5fd; }
    .output p { margin: 5px 0; }
    .output ul { margin: 6px 0; padding-left: 18px; }
    .output li { margin-bottom: 5px; }
    .output code {
      background: rgba(15, 23, 42, 0.75);
      padding: 1px 5px;
      border-radius: 5px;
      color: #7dd3fc;
      font-size: 12.5px;
    }

    .status {
      margin-top: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 12.5px;
    }
    .status.info { background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.3); color: #bae6fd; }
    .status.err { background: rgba(251, 113, 133, 0.14); border: 1px solid rgba(251, 113, 133, 0.35); color: #fecdd3; }
    .status.ok { background: rgba(52, 211, 153, 0.14); border: 1px solid rgba(52, 211, 153, 0.35); color: #a7f3d0; }

    /* Flashcard */
    .flashcard {
      margin-top: 12px;
      min-height: 175px;
      padding: 18px;
      border-radius: 14px;
      border: 1.5px solid rgba(56, 189, 248, 0.4);
      background: linear-gradient(155deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95));
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: center;
      text-align: center;
      transition: transform 0.2s, border-color 0.2s;
    }
    .flashcard:hover { transform: translateY(-2px); border-color: var(--accent2); }
    .fc-side { font-size: 11px; color: var(--accent); font-weight: 700; letter-spacing: 0.5px; margin-bottom: 8px; text-transform: uppercase; }
    .fc-text { font-size: 14.5px; font-weight: 600; color: #fff; }
    .fc-hint { font-size: 11px; color: var(--muted); margin-top: 12px; }
    .fc-nav { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; gap: 8px; }

    /* Self-Practice Quiz */
    .quiz-card {
      margin-top: 10px;
      padding: 12px;
      border-radius: 12px;
      background: var(--card);
      border: 1px solid var(--border);
    }
    .quiz-q { font-weight: 700; margin-bottom: 8px; color: #f8fafc; }
    .quiz-choice {
      display: block;
      width: 100%;
      text-align: left;
      margin-bottom: 6px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.65);
      color: var(--text);
      font-size: 13px;
      cursor: pointer;
    }
    .quiz-choice:hover:not(:disabled) { border-color: var(--accent); }
    .quiz-choice.correct { background: rgba(52, 211, 153, 0.2); border-color: var(--green); color: #a7f3d0; }
    .quiz-choice.wrong { background: rgba(251, 113, 133, 0.2); border-color: var(--red); color: #fecdd3; }
    .quiz-exp { margin-top: 8px; font-size: 12.5px; color: #cbd5e1; padding: 8px; border-radius: 8px; background: rgba(15, 23, 42, 0.55); }

    /* Settings */
    .field { margin-bottom: 11px; }
    .field label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; font-weight: 600; }
    .field input, .field select {
      width: 100%;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.8);
      color: var(--text);
      font-size: 13px;
      outline: none;
    }
    .field input:focus, .field select:focus { border-color: var(--accent); }
    .check-row { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text); margin: 8px 0; }
    .footer {
      padding: 8px 14px;
      border-top: 1px solid var(--border);
      font-size: 11px;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(15, 23, 42, 0.65);
    }
    .footer a { color: var(--accent); text-decoration: none; }
  `;

  shadow.innerHTML = `
    <style>${STYLE}</style>
    <button class="sel-pill" id="sel-pill" title="ส่งข้อความที่เลือกไปให้ StudyMate AI">🧠 ถาม StudyMate AI</button>
    <button class="fab" id="fab" title="เปิด/ปิด StudyMate AI (Alt + S)">🧠</button>
    <div class="panel" id="panel" role="dialog" aria-label="StudyMate AI">
      <div class="header" id="drag-handle">
        <div class="brand">
          <span style="font-size:20px;">🧠</span>
          <div>
            <div class="brand-title">StudyMate AI</div>
            <div class="brand-sub">ผู้ช่วยสรุปบทเรียน & ติวสอบ • NEWSOYES</div>
          </div>
        </div>
        <div class="hbtn-row">
          <button class="icon-btn" id="btn-min" title="ซ่อนหน้าต่าง">−</button>
        </div>
      </div>
      <div class="tabs">
        <button class="tab active" data-tab="summary">📝 สรุป</button>
        <button class="tab" data-tab="explain">💡 อธิบาย</button>
        <button class="tab" data-tab="flashcards">🃏 การ์ด</button>
        <button class="tab" data-tab="quiz">🎯 ซ้อมมือ</button>
        <button class="tab" data-tab="settings">⚙️ ตั้งค่า</button>
      </div>
      <div class="body" id="body"></div>
      <div class="footer">
        <span>คีย์ลัด: <kbd>Alt+S</kbd> • <span id="provider-label"></span></span>
        <a href="https://github.com/newsoyes/studymate-ai-userscript" target="_blank" rel="noopener">GitHub</a>
      </div>
    </div>
  `;

  const $ = (sel) => shadow.querySelector(sel);
  const panel = $('#panel');
  const fab = $('#fab');
  const selPill = $('#sel-pill');
  const bodyEl = $('#body');
  const providerLabel = $('#provider-label');

  let activeTab = 'summary';
  let isBusy = false;
  let lastMarkdown = '';
  let cachedSelection = '';
  let flashcardState = { cards: [], idx: 0, flipped: false };
  let quizState = { items: [], answers: {} };

  function updateProviderBadge() {
    providerLabel.textContent = config.provider === 'gemini'
      ? `Gemini (${config.geminiModel})`
      : `Groq (${config.groqModel})`;
  }

  function togglePanel(forceOpen) {
    const next = typeof forceOpen === 'boolean' ? forceOpen : !panel.classList.contains('open');
    panel.classList.toggle('open', next);
    if (next) {
      const sel = getSelectedText();
      if (sel) cachedSelection = sel;
      renderTab();
    }
  }

  // ลากย้ายหน้าต่าง
  (function enableDrag() {
    const handle = $('#drag-handle');
    let dragging = false;
    let startX = 0, startY = 0, origRight = 22, origBottom = 88;
    handle.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = panel.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origRight = window.innerWidth - rect.right;
      origBottom = window.innerHeight - rect.bottom;
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      panel.style.right = `${Math.max(8, Math.min(window.innerWidth - 120, origRight - dx))}px`;
      panel.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 120, origBottom - dy))}px`;
    });
    window.addEventListener('mouseup', () => { dragging = false; });
  })();

  // ปุ่มลอยตอนคลุมดำข้อความ
  document.addEventListener('mouseup', (e) => {
    if (!config.selectionPill) {
      selPill.style.display = 'none';
      return;
    }
    if (e.composedPath().includes(host)) return;
    setTimeout(() => {
      const txt = getSelectedText();
      if (txt.length >= 8 && txt.length <= 4000) {
        cachedSelection = txt;
        selPill.style.left = `${Math.min(window.innerWidth - 170, Math.max(10, e.clientX + 10))}px`;
        selPill.style.top = `${Math.min(window.innerHeight - 46, Math.max(10, e.clientY - 38))}px`;
        selPill.style.display = 'flex';
      } else {
        selPill.style.display = 'none';
      }
    }, 30);
  });

  selPill.addEventListener('click', () => {
    selPill.style.display = 'none';
    activeTab = 'explain';
    syncTabButtons();
    togglePanel(true);
    runStudyAction('explain');
  });

  fab.addEventListener('click', () => togglePanel());
  $('#btn-min').addEventListener('click', () => togglePanel(false));

  document.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      togglePanel();
    }
  });

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('🧠 เปิด/ปิด StudyMate AI', () => togglePanel());
  }

  function syncTabButtons() {
    shadow.querySelectorAll('.tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
  }

  shadow.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      syncTabButtons();
      renderTab();
    });
  });

  function renderSourceBar() {
    const liveSel = getSelectedText();
    const sel = liveSel || cachedSelection;
    if (sel) {
      return `
        <div class="source-bar">
          <span>📌 ใช้ข้อความที่คลุมดำ (${sel.length.toLocaleString()} ตัวอักษร)</span>
          <button class="icon-btn" id="btn-clear-sel" title="ล้างข้อความที่เลือกเพื่อใช้ทั้งหน้าเว็บ">✕</button>
        </div>
      `;
    }
    return `
      <div class="source-bar">
        <span>📄 ดึงเนื้อหาหลักจากหน้าเว็บปัจจุบันอัตโนมัติ</span>
        <span class="source-badge">Auto-Read</span>
      </div>
    `;
  }

  function wireSourceBarClear() {
    const btn = $('#btn-clear-sel');
    if (btn) {
      btn.addEventListener('click', () => {
        cachedSelection = '';
        if (window.getSelection) window.getSelection().removeAllRanges();
        renderTab();
      });
    }
  }

  function renderTab() {
    updateProviderBadge();

    if (activeTab === 'settings') {
      renderSettingsTab();
      return;
    }

    const meta = {
      summary: { btn: '✨ สรุปบทเรียนหน้านี้ด้วย AI', hint: 'สรุปประเด็นสำคัญ คำศัพท์หลัก และสรุป 3 บรรทัดจากบทความหรือข้อความที่คลุมดำ' },
      explain: { btn: '💡 อธิบายเนื้อหาแบบเข้าใจง่าย', hint: 'คลุมดำคำศัพท์หรือย่อหน้าที่สงสัย แล้วกดปุ่มเพื่อให้ AI อธิบายพร้อมตัวอย่าง' },
      flashcards: { btn: '🃏 สร้างแฟลชการ์ดทบทวน 5 ใบ', hint: 'สร้างการ์ดคำถาม–คำตอบแบบพลิกได้ เพื่อช่วยจำแนวคิดสำคัญก่อนสอบ' },
      quiz: { btn: '🎯 สร้างข้อสอบซ้อมมือ 4 ข้อ', hint: 'สร้างแบบฝึกหัดปรนัย 4 ตัวเลือกจากบทความนี้ไว้ลองทำเองพร้อมเฉลยละเอียด' },
    }[activeTab];

    bodyEl.innerHTML = `
      ${renderSourceBar()}
      <button class="btn-primary" id="btn-run" ${isBusy ? 'disabled' : ''}>${isBusy ? '⏳ กำลังวิเคราะห์ด้วย AI...' : meta.btn}</button>
      <div id="result-area"></div>
    `;
    wireSourceBarClear();

    $('#btn-run').addEventListener('click', () => runStudyAction(activeTab));

    const resArea = $('#result-area');
    if (activeTab === 'flashcards' && flashcardState.cards.length > 0) {
      renderFlashcards(resArea);
    } else if (activeTab === 'quiz' && quizState.items.length > 0) {
      renderQuiz(resArea);
    } else if ((activeTab === 'summary' || activeTab === 'explain') && lastMarkdown) {
      renderMarkdownResult(resArea, lastMarkdown);
    } else {
      resArea.innerHTML = `<div class="status info">💡 ${meta.hint}</div>`;
    }
  }

  async function runStudyAction(mode) {
    if (isBusy) return;
    const sourceText = getSelectedText() || cachedSelection || extractPageContent();
    if (!sourceText || sourceText.length < 20) {
      $('#result-area').innerHTML = '<div class="status err">⚠️ ไม่พบเนื้อหาข้อความบนหน้านี้ กรุณาลองคลุมดำข้อความที่ต้องการก่อนกดรัน</div>';
      return;
    }

    isBusy = true;
    const runBtn = $('#btn-run');
    if (runBtn) {
      runBtn.disabled = true;
      runBtn.textContent = '⏳ กำลังประมวลผลด้วย AI...';
    }
    const resArea = $('#result-area');
    resArea.innerHTML = '<div class="status info">🤖 กำลังส่งเนื้อหาไปวิเคราะห์กับ AI กรุณารอสักครู่...</div>';

    try {
      const { system, user } = buildPrompts(mode, sourceText);
      const reply = await callAI(system, user);

      if (mode === 'flashcards') {
        const parsed = extractJsonBlock(reply);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('AI ตอบกลับรูปแบบแฟลชการ์ดไม่ครบถ้วน กรุณากดสร้างใหม่อีกครั้ง');
        }
        flashcardState = {
          cards: parsed.map((c) => ({ front: c.front || c.question || '-', back: c.back || c.answer || '-' })),
          idx: 0,
          flipped: false,
        };
        renderFlashcards(resArea);
      } else if (mode === 'quiz') {
        const parsed = extractJsonBlock(reply);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('AI ตอบกลับรูปแบบข้อสอบซ้อมมือไม่ครบถ้วน กรุณากดสร้างใหม่อีกครั้ง');
        }
        quizState = {
          items: parsed.filter((q) => q && q.question && Array.isArray(q.choices)),
          answers: {},
        };
        renderQuiz(resArea);
      } else {
        lastMarkdown = reply;
        renderMarkdownResult(resArea, reply);
      }
    } catch (err) {
      resArea.innerHTML = `<div class="status err">⚠️ ${escapeHtml(err.message || String(err))}</div>`;
    } finally {
      isBusy = false;
      const btnNow = $('#btn-run');
      if (btnNow) {
        const labels = {
          summary: '✨ สรุปบทเรียนหน้านี้ด้วย AI',
          explain: '💡 อธิบายเนื้อหาแบบเข้าใจง่าย',
          flashcards: '🃏 สร้างแฟลชการ์ดทบทวน 5 ใบ',
          quiz: '🎯 สร้างข้อสอบซ้อมมือ 4 ข้อ',
        };
        btnNow.disabled = false;
        btnNow.textContent = labels[activeTab] || '✨ วิเคราะห์ด้วย AI';
      }
    }
  }

  function renderMarkdownResult(container, md) {
    container.innerHTML = `
      <div class="output">${renderSimpleMarkdown(md)}</div>
      <div class="btn-row">
        <button class="btn-secondary" id="btn-copy-md">📋 คัดลอกโน้ต</button>
        <button class="btn-secondary" id="btn-dl-md">💾 บันทึกไฟล์ .md</button>
      </div>
    `;
    container.querySelector('#btn-copy-md').addEventListener('click', async (e) => {
      await navigator.clipboard.writeText(md);
      e.target.textContent = '✅ คัดลอกแล้ว!';
      setTimeout(() => { e.target.textContent = '📋 คัดลอกโน้ต'; }, 1600);
    });
    container.querySelector('#btn-dl-md').addEventListener('click', () => {
      const blob = new Blob([`# บันทึกสรุปจาก StudyMate AI\n\nแหล่งที่มา: ${location.href}\n\n${md}\n`], {
        type: 'text/markdown;charset=utf-8',
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `studymate-notes-${Date.now()}.md`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  function renderFlashcards(container) {
    const { cards, idx, flipped } = flashcardState;
    const card = cards[idx];
    container.innerHTML = `
      <div class="flashcard" id="fc-box">
        <div class="fc-side">${flipped ? '✅ คำตอบ / คำอธิบาย' : '❓ คำถาม / คำศัพท์'} (${idx + 1}/${cards.length})</div>
        <div class="fc-text">${escapeHtml(flipped ? card.back : card.front)}</div>
        <div class="fc-hint">👆 คลิกที่การ์ดเพื่อพลิกดู${flipped ? 'คำถาม' : 'เฉลย'}</div>
      </div>
      <div class="fc-nav">
        <button class="btn-secondary" id="fc-prev">◀ ก่อนหน้า</button>
        <button class="btn-secondary" id="fc-flip">🔄 พลิกการ์ด</button>
        <button class="btn-secondary" id="fc-next">ถัดไป ▶</button>
      </div>
    `;
    const flip = () => {
      flashcardState.flipped = !flashcardState.flipped;
      renderFlashcards(container);
    };
    container.querySelector('#fc-box').addEventListener('click', flip);
    container.querySelector('#fc-flip').addEventListener('click', flip);
    container.querySelector('#fc-prev').addEventListener('click', () => {
      flashcardState.idx = (idx - 1 + cards.length) % cards.length;
      flashcardState.flipped = false;
      renderFlashcards(container);
    });
    container.querySelector('#fc-next').addEventListener('click', () => {
      flashcardState.idx = (idx + 1) % cards.length;
      flashcardState.flipped = false;
      renderFlashcards(container);
    });
  }

  function renderQuiz(container) {
    const { items, answers } = quizState;
    const answeredCount = Object.keys(answers).length;
    const score = items.reduce((acc, q, i) => acc + (answers[i] === q.answerIndex ? 1 : 0), 0);

    const scoreBanner = answeredCount === items.length && items.length > 0
      ? `<div class="status ok">🏆 ทำครบแล้ว! คะแนนซ้อมมือของคุณ: <strong>${score} / ${items.length}</strong></div>`
      : '';

    const html = items.map((q, qi) => {
      const picked = answers[qi];
      const hasAnswered = picked !== undefined;
      const choicesHtml = q.choices.map((ch, ci) => {
        let cls = 'quiz-choice';
        if (hasAnswered) {
          if (ci === q.answerIndex) cls += ' correct';
          else if (ci === picked) cls += ' wrong';
        }
        return `<button class="${cls}" data-q="${qi}" data-c="${ci}" ${hasAnswered ? 'disabled' : ''}>${String.fromCharCode(65 + ci)}. ${escapeHtml(ch)}</button>`;
      }).join('');

      const expHtml = hasAnswered
        ? `<div class="quiz-exp">💡 <strong>เฉลย:</strong> ${escapeHtml(q.explanation || 'คำตอบที่ถูกต้องคือข้อสีเขียว')}</div>`
        : '';

      return `
        <div class="quiz-card">
          <div class="quiz-q">ข้อ ${qi + 1}. ${escapeHtml(q.question)}</div>
          ${choicesHtml}
          ${expHtml}
        </div>
      `;
    }).join('');

    container.innerHTML = `${scoreBanner}${html}`;
    container.querySelectorAll('.quiz-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qi = Number(btn.dataset.q);
        const ci = Number(btn.dataset.c);
        quizState.answers[qi] = ci;
        renderQuiz(container);
      });
    });
  }

  function renderSettingsTab() {
    const geminiOpts = MODELS.gemini.map(
      (m) => `<option value="${m.id}" ${config.geminiModel === m.id ? 'selected' : ''}>${m.label}</option>`
    ).join('');
    const groqOpts = MODELS.groq.map(
      (m) => `<option value="${m.id}" ${config.groqModel === m.id ? 'selected' : ''}>${m.label}</option>`
    ).join('');

    bodyEl.innerHTML = `
      <div class="field">
        <label>ผู้ให้บริการ AI (เลือกใช้ได้ฟรีทั้งคู่)</label>
        <select id="cfg-provider">
          <option value="gemini" ${config.provider === 'gemini' ? 'selected' : ''}>✨ Google Gemini (aistudio.google.com)</option>
          <option value="groq" ${config.provider === 'groq' ? 'selected' : ''}>⚡ Groq Cloud (console.groq.com)</option>
        </select>
      </div>

      <div class="field">
        <label>🔑 Google Gemini API Key</label>
        <input type="password" id="cfg-gemini-key" placeholder="AIzaSy..." value="${escapeHtml(config.geminiKey)}" />
      </div>
      <div class="field">
        <label>โมเดล Gemini</label>
        <select id="cfg-gemini-model">${geminiOpts}</select>
      </div>

      <div class="field">
        <label>🔑 Groq API Key</label>
        <input type="password" id="cfg-groq-key" placeholder="gsk_..." value="${escapeHtml(config.groqKey)}" />
      </div>
      <div class="field">
        <label>โมเดล Groq</label>
        <select id="cfg-groq-model">${groqOpts}</select>
      </div>

      <div class="field">
        <label>ภาษาผลลัพธ์</label>
        <select id="cfg-lang">
          <option value="th" ${config.outputLang === 'th' ? 'selected' : ''}>🇹🇭 ภาษาไทยอ่านง่าย</option>
          <option value="th-en" ${config.outputLang === 'th-en' ? 'selected' : ''}>🇹🇭+🇬🇧 ไทยพร้อมศัพท์เทคนิคอังกฤษ</option>
        </select>
      </div>

      <label class="check-row">
        <input type="checkbox" id="cfg-sel-pill" ${config.selectionPill ? 'checked' : ''} />
        แสดงปุ่มลอย "🧠 ถาม StudyMate AI" เมื่อคลุมดำข้อความ
      </label>

      <div class="btn-row">
        <button class="btn-primary" id="btn-save-cfg">💾 บันทึกการตั้งค่า</button>
        <button class="btn-secondary" id="btn-test-api" style="flex:0.65;">🧪 ทดสอบ API</button>
      </div>
      <div id="cfg-status"></div>
      <div class="status info" style="margin-top:10px;">
        🔒 API Key จะถูกเก็บไว้เฉพาะใน Tampermonkey บนเครื่องของคุณเท่านั้น และส่งตรงไปยังเซิร์ฟเวอร์ทางการของ Google / Groq เท่านั้น
      </div>
    `;

    const collectForm = () => ({
      ...config,
      provider: $('#cfg-provider').value,
      geminiKey: $('#cfg-gemini-key').value.trim(),
      geminiModel: $('#cfg-gemini-model').value,
      groqKey: $('#cfg-groq-key').value.trim(),
      groqModel: $('#cfg-groq-model').value,
      outputLang: $('#cfg-lang').value,
      selectionPill: $('#cfg-sel-pill').checked,
    });

    $('#btn-save-cfg').addEventListener('click', () => {
      config = collectForm();
      saveConfig(config);
      updateProviderBadge();
      $('#cfg-status').innerHTML = '<div class="status ok">✅ บันทึกการตั้งค่าเรียบร้อยแล้ว!</div>';
    });

    $('#btn-test-api').addEventListener('click', async () => {
      config = collectForm();
      saveConfig(config);
      updateProviderBadge();
      const box = $('#cfg-status');
      box.innerHTML = '<div class="status info">⏳ กำลังทดสอบเชื่อมต่อ API...</div>';
      try {
        const res = await callAI('ตอบกลับสั้นๆ ว่าพร้อมใช้งาน', 'สวัสดี ทดสอบการเชื่อมต่อ');
        box.innerHTML = `<div class="status ok">✅ เชื่อมต่อสำเร็จ! AI ตอบกลับ: "${escapeHtml(res.slice(0, 80))}"</div>`;
      } catch (err) {
        box.innerHTML = `<div class="status err">❌ ${escapeHtml(err.message)}</div>`;
      }
    });
  }

  updateProviderBadge();
})();
