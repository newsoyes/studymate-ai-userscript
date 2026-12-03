<div align="center">

# 🧠 StudyMate AI — ผู้ช่วยสรุปบทเรียนและติวสอบบนเบราว์เซอร์
### Tampermonkey Userscript + Floating Glassmorphism UI + Gemini & Groq AI
**"สรุปบทความยาวในคลิกเดียว • คลุมดำถามศัพท์ยาก • สร้างแฟลชการ์ดพลิกได้ • ซ้อมทำข้อสอบทบทวนด้วยตัวเอง"**

<p>
  <a href="https://raw.githubusercontent.com/newsoyes/studymate-ai-userscript/main/studymate-ai.user.js">
    <img src="https://img.shields.io/badge/⚡%20ติดตั้งสคริปต์-1--Click%20Install%20(Tampermonkey)-0EA5E9?style=for-the-badge&logo=tampermonkey&logoColor=white" alt="1-Click Install" />
  </a>
  <a href="https://newsoyes.github.io/studymate-ai-userscript/">
    <img src="https://img.shields.io/badge/🌐%20Live%20Demo-หน้าเว็บเดโม%20%26%20สนามทดสอบ-7C3AED?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live Demo" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/AI-Gemini%202.5%20Flash%20%7C%20Groq%20Llama%203.3-10B981?style=for-the-badge" alt="Gemini & Groq AI" />
  <img src="https://img.shields.io/badge/UI-Shadow%20DOM%20Glassmorphism-6366F1?style=for-the-badge" alt="Shadow DOM UI" />
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge%20%7C%20Brave%20%7C%20Firefox-F59E0B?style=for-the-badge" alt="Browsers" />
  <img src="https://img.shields.io/badge/License-MIT-0284C7?style=for-the-badge" alt="MIT License" />
</p>

<p>
  <a href="#-ภาพรวมโปรเจกต์">💡 ภาพรวม</a> •
  <a href="#-จุดเด่นและ-4-โหมดการทำงาน">✨ 4 โหมดเด่น</a> •
  <a href="#-วิธีติดตั้งตั้งแต่ศูนย์-step-by-step">🚀 วิธีติดตั้ง</a> •
  <a href="#-วิธีขอ-api-key-ฟรี">🔑 ขอ API Key ฟรี</a> •
  <a href="#-วิธีใช้งานและคีย์ลัด">📖 วิธีใช้งาน</a> •
  <a href="#-สถาปัตยกรรมและความปลอดภัย">🔒 ความปลอดภัย</a>
</p>

</div>

---

## 💡 ภาพรวมโปรเจกต์

**StudyMate AI** คือสคริปต์เสริมบนเว็บเบราว์เซอร์ (**Tampermonkey Userscript**) สำหรับนักเรียน นักศึกษา และคนทำงานที่ต้องอ่านบทความ เอกสารทางเทคนิค หรือบทเรียนออนไลน์จำนวนมาก มาพร้อม **หน้าต่างลอยสไตล์ Dark Glassmorphism** ที่สร้างใน **Shadow DOM** แยกออกจากโค้ดของหน้าเว็บอย่างสมบูรณ์ ทำให้ดีไซน์ไม่เพี้ยนบนทุกเว็บไซต์!

> 🌐 **เปิดดูตัวอย่าง UI และบทความสนามทดสอบออนไลน์ได้ทันที:**  
> 👉 [https://newsoyes.github.io/studymate-ai-userscript/](https://newsoyes.github.io/studymate-ai-userscript/)

---

## ✨ จุดเด่นและ 4 โหมดการทำงาน

| โหมด / ฟีเจอร์ | รายละเอียดการทำงาน |
| :--- | :--- |
| 📝 **1. สรุปบทเรียน (Smart Summary)** | ดึงเนื้อหาหลักจากหน้าเว็บ (หรือข้อความที่คลุมดำ) มาสรุปเป็นภาพรวม 3 บรรทัด, ประเด็นสำคัญ และคำศัพท์หลัก พร้อมปุ่มคัดลอกและบันทึกเป็นไฟล์ `.md` |
| 💡 **2. อธิบายแบบเข้าใจง่าย (ELI5 Explainer)** | คลุมดำคำศัพท์เทคนิคหรือย่อหน้าภาษาอังกฤษ/ไทย แล้วกดปุ่มลอย **`🧠 ถาม StudyMate AI`** เพื่อรับคำอธิบายง่ายๆ พร้อมตัวอย่างเปรียบเทียบ |
| 🃏 **3. แฟลชการ์ดทบทวน (Interactive Flashcards)** | แปลงเนื้อหาที่กำลังอ่านเป็นแฟลชการ์ดคำถาม–คำตอบ 5 ใบแบบ **คลิกพลิกการ์ดได้จริง** เพื่อช่วยจำก่อนสอบ |
| 🎯 **4. ข้อสอบซ้อมมือ (Self-Practice Quiz)** | สร้างแบบฝึกหัดปรนัย 4 ตัวเลือกจำนวน 4 ข้อจากบทเรียน ให้คุณลองกดตอบด้วยตัวเอง พร้อมตรวจคะแนนและอธิบายเหตุผลเฉลยทุกข้อ |
| ⚡ **รองรับ 2 ค่าย AI ฟรี (Dual Provider)** | สลับใช้งานได้ทั้ง **Google Gemini** (`gemini-2.5-flash` / `gemini-2.0-flash`) และ **Groq Cloud** (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`) |
| 🪟 **Floating HUD แยกด้วย Shadow DOM** | ลากย้ายตำแหน่งหน้าต่างได้อิสระ ไม่ชน CSS เว็บอื่น เปิด–ปิดไวด้วยปุ่มลอยมุมขวาล่างหรือคีย์ลัด <kbd>Alt</kbd> + <kbd>S</kbd> |

---

## 🚀 วิธีติดตั้งตั้งแต่ศูนย์ (Step-by-Step)

### ขั้นตอนที่ 1: ติดตั้งส่วนขยาย Tampermonkey บนเบราว์เซอร์

เลือกติดตั้งให้ตรงกับเบราว์เซอร์ที่คุณใช้งาน (ฟรี 100%):
- **Google Chrome / Brave:** [ติดตั้ง Tampermonkey จาก Chrome Web Store](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
- **Microsoft Edge:** [ติดตั้ง Tampermonkey จาก Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd)
- **Mozilla Firefox:** [ติดตั้ง Tampermonkey จาก Firefox Add-ons](https://addons.mozilla.org/firefox/addon/tampermonkey/)

> [!IMPORTANT]
> **สำคัญสำหรับ Chrome / Edge รุ่นใหม่ (Manifest V3):**  
> หลังติดตั้ง Tampermonkey ให้ไปที่หน้าจัดการส่วนขยาย (`chrome://extensions` หรือ `edge://extensions`) แล้วเปิดสวิตช์ **โหมดนักพัฒนา (Developer Mode)** หรือเข้าไปที่รายละเอียดของ Tampermonkey แล้วเปิด **อนุญาตสคริปต์ผู้ใช้ (Allow User Scripts)** เพื่อให้สคริปต์ทำงานได้ครับ

---

### ขั้นตอนที่ 2: ติดตั้งสคริปต์ `StudyMate AI`

#### วิธีที่ A: ติดตั้งใน 1 คลิก (แนะนำ ⚡)
1. กดลิงก์นี้ 👉 **[⚡ ติดตั้ง studymate-ai.user.js](https://raw.githubusercontent.com/newsoyes/studymate-ai-userscript/main/studymate-ai.user.js)**
2. หน้าต่าง Tampermonkey จะเปิดขึ้นมาโดยอัตโนมัติ
3. กดปุ่ม **ติดตั้ง (Install)** เป็นอันเสร็จเรียบร้อย!

#### วิธีที่ B: คัดลอกโค้ดไปวางเอง (Manual)
1. เปิดไฟล์ [`studymate-ai.user.js`](studymate-ai.user.js) ในรีโปนี้แล้วคัดลอกโค้ดทั้งหมด
2. คลิกไอคอน **Tampermonkey** มุมขวาบนเบราว์เซอร์ → เลือก **สร้างสคริปต์ใหม่ (Create a new script...)**
3. ลบโค้ดตัวอย่างเดิมออกทั้งหมด แล้ววางโค้ด `studymate-ai.user.js` ลงไป
4. กด <kbd>Ctrl</kbd> + <kbd>S</kbd> เพื่อบันทึก

---

## 🔑 วิธีขอ API Key ฟรี

StudyMate AI ทำงานแบบ **BYOK (Bring Your Own Key)** — คุณสามารถขอคีย์ฟรีได้ภายใน 1 นาที เลือกค่ายใดค่ายหนึ่ง (หรือใส่ทั้งคู่ไว้สลับใช้ก็ได้):

| ค่าย AI | เว็บไซต์ขอคีย์ฟรี | รูปแบบคีย์ | จุดเด่น |
| :--- | :--- | :---: | :--- |
| ✨ **Google Gemini** | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | `AIzaSy...` | ภาษาไทยสละสลวยมาก รองรับบทความยาวได้ดี |
| ⚡ **Groq Cloud** | [console.groq.com/keys](https://console.groq.com/keys) | `gsk_...` | ประมวลผลเร็วมาก (Llama 3.3 70B) เหมาะกับสรุปและซ้อมมือไวๆ |

### วิธีใส่คีย์ลงใน StudyMate AI
1. เปิดหน้าเว็บใดก็ได้ (หรือเปิด [หน้าสนามทดสอบเดโม](https://newsoyes.github.io/studymate-ai-userscript/))
2. กดปุ่มวงกลม **🧠** มุมขวาล่าง หรือกด <kbd>Alt</kbd> + <kbd>S</kbd>
3. ไปที่แท็บ **⚙️ ตั้งค่า** → วาง API Key ที่ได้มา → กด **💾 บันทึกการตั้งค่า**
4. กดปุ่ม **🧪 ทดสอบ API** เพื่อเช็กว่าเชื่อมต่อเรียบร้อยแล้ว!

---

## 📖 วิธีใช้งานและคีย์ลัด

| การกระทำ | วิธีทำ |
| :--- | :--- |
| **เปิด / ซ่อนหน้าต่าง StudyMate AI** | คลิกปุ่ม **🧠** มุมขวาล่าง หรือกดคีย์ลัด <kbd>Alt</kbd> + <kbd>S</kbd> |
| **สรุปทั้งหน้าเว็บอัตโนมัติ** | เปิดแท็บ **📝 สรุป** แล้วกดปุ่ม **✨ สรุปบทเรียนหน้านี้ด้วย AI** |
| **ถามเฉพาะย่อหน้าหรือคำศัพท์ที่สงสัย** | ใช้เมาส์ **คลุมดำข้อความ** → กดปุ่มลอย **🧠 ถาม StudyMate AI** |
| **ทบทวนด้วยแฟลชการ์ด** | เปิดแท็บ **🃏 การ์ด** → กดสร้างแฟลชการ์ด แล้วคลิกที่การ์ดเพื่อพลิกดูเฉลย |
| **ซ้อมทำข้อสอบทบทวนตัวเอง** | เปิดแท็บ **🎯 ซ้อมมือ** → กดสร้างข้อสอบ แล้วลองเลือกคำตอบเพื่อเช็กคะแนนและเหตุผล |
| **ย้ายตำแหน่งหน้าต่าง** | คลิกค้างที่แถบหัวด้านบนของหน้าต่าง StudyMate AI แล้วลากไปวางจุดที่ต้องการ |
| **เก็บโน้ตไว้อ่านทีหลัง** | กดปุ่ม **📋 คัดลอกโน้ต** หรือ **💾 บันทึกไฟล์ `.md`** ใต้ผลสรุป |

---

## 🔒 สถาปัตยกรรมและความปลอดภัย

```mermaid
flowchart LR
    WEB["🌐 หน้าเว็บบทความ<br>(Selection / Main Article)"] -->|"ดึงข้อความเมื่อผู้ใช้กดสั่งเท่านั้น"| UI["🧠 StudyMate AI HUD<br>(Shadow DOM Isolated)"]
    UI <-->|"GM_getValue / GM_setValue<br>(เก็บเฉพาะบนเครื่องผู้ใช้)"| STORE[("🔑 Local Tampermonkey Storage")]
    UI <-->|"GM_xmlhttpRequest (HTTPS)"| AI["✨ Gemini API / ⚡ Groq API"]
```

- **ความเป็นส่วนตัวสูง:** API Key เก็บไว้เฉพาะใน Tampermonkey Storage บนเครื่องของคุณเอง ไม่มีการส่งข้อมูลไปยังเซิร์ฟเวอร์ตัวกลางของบุคคลที่สาม
- **ทำงานตามคำสั่งผู้ใช้เท่านั้น:** สคริปต์จะอ่านเนื้อหาบนหน้าเว็บเฉพาะตอนที่คุณกดปุ่มเรียกวิเคราะห์ และตั้งค่า `@exclude` อัตโนมัติไม่ให้รันบนหน้าล็อกอินบัญชี Google หรือเว็บไซต์ธนาคาร
- **เจตนาการใช้งาน:** โปรเจกต์นี้พัฒนาขึ้นเพื่อช่วย **สรุปบทเรียน อธิบายคำศัพท์ และสร้างแบบฝึกหัดซ้อมมือทบทวนความรู้ด้วยตนเอง** เท่านั้น

---

## 📁 โครงสร้างโปรเจกต์

```text
studymate-ai-userscript/
├── studymate-ai.user.js    # โค้ดหลัก Tampermonkey Userscript (พร้อมใช้งานทันที)
├── index.html              # หน้าเว็บเดโม UI + สนามทดสอบบทความ 3 เรื่อง (GitHub Pages)
├── open-demo.bat           # สคริปต์ดับเบิลคลิกเปิดหน้าเดโมในเครื่องบน Windows
├── tests/
│   └── validate.mjs        # ชุดทดสอบ Syntax, Metadata Header, JSON Parser และ XSS Escaping
├── LICENSE                 # สัญญาอนุญาต MIT
└── README.md               # คู่มือภาษาไทยฉบับสมบูรณ์
```

### รันชุดทดสอบอัตโนมัติ (สำหรับนักพัฒนา)
```bash
node --check studymate-ai.user.js
node tests/validate.mjs
```

---

## 📄 สัญญาอนุญาต (License)

พัฒนาโดย **ชัชชัย ใยมาก (NEWSOYES)** ([@newsoyes](https://github.com/newsoyes)) — เผยแพร่ภายใต้สัญญาอนุญาต [MIT License](LICENSE)
