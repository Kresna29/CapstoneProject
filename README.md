# 🎯 CareerMatch AI

**Platform Karier Cerdas untuk Mahasiswa & Fresh Graduate Indonesia**

CareerMatch AI adalah aplikasi web berbasis AI yang dirancang khusus untuk membantu mahasiswa, fresh graduate, dan pencari kerja entry-level Indonesia dalam menavigasi perjalanan karier mereka.

---

## ✨ Fitur Utama

| Modul | Deskripsi |
|---|---|
| 🏠 **Dashboard** | Ringkasan profil kandidat, statistik karier, dan insight personal |
| 📄 **CV Analyzer** | Analisis CV, ekstraksi skill/pendidikan/pengalaman, skor CV, dan saran perbaikan |
| 💼 **Job Matching** | Pencocokan profil dengan 20 lowongan kerja nyata dari perusahaan Indonesia, diurutkan berdasarkan skor kecocokan |
| 📈 **Skill Gap Analysis** | Identifikasi skill yang kurang, peta kategori skill, dan rekomendasi jalur pengembangan |
| 👤 **Career Profile** | Tampilan lengkap profil kandidat beserta hasil analisis |

---

## 🚀 Cara Menjalankan Secara Lokal

### Metode 1 — VS Code Live Server (Direkomendasikan)
1. Install ekstensi **Live Server** di VS Code
2. Buka folder `CareerMatchAI` di VS Code
3. Klik kanan `index.html` → **Open with Live Server**
4. Aplikasi terbuka di `http://127.0.0.1:5500`

### Metode 2 — Python HTTP Server
```bash
# Python 3
python -m http.server 8080

# Buka browser: http://localhost:8080
```

### Metode 3 — Node.js (npx serve)
```bash
npx serve .
# Buka URL yang ditampilkan di terminal
```

> ⚠️ **Penting:** Jangan buka `index.html` langsung sebagai file (file://) karena fetch API membutuhkan HTTP server untuk memuat `data/jobs.json`.

---

## 📁 Struktur Proyek

```
CareerMatchAI/
├── index.html          # Entry point utama
├── css/
│   └── style.css       # Semua styling (Navy/Blue theme, responsive)
├── js/
│   └── app.js          # Logika aplikasi lengkap (routing, matching, analisis)
├── data/
│   └── jobs.json       # Dataset 20 lowongan kerja Indonesia
└── README.md
```

---

## 🎓 Cara Menggunakan

### 1. Analisis CV Anda
1. Klik **"CV Analyzer"** di sidebar kiri
2. Klik tombol **"📋 Isi Data Sampel"** untuk melihat demo, atau isi form manual
3. Klik **"🔍 Analisis CV Saya Sekarang"**
4. Lihat skor CV, skill teridentifikasi, dan saran perbaikan

### 2. Temukan Lowongan Cocok
1. Klik **"Job Matching"** di sidebar
2. Lowongan otomatis diurutkan berdasarkan kecocokan skill Anda
3. Klik kartu lowongan untuk melihat detail lengkap
4. Lihat skill yang dimiliki ✅ vs yang perlu dipelajari ❌
5. Gunakan filter untuk menyempurnakan pencarian

### 3. Analisis Skill Gap
1. Klik **"Skill Gap Analysis"** di sidebar
2. Lihat skill apa yang paling banyak dibutuhkan industri
3. Ikuti rekomendasi jalur pembelajaran yang dipersonalisasi
4. Prioritaskan skill dengan label "Prioritas Tinggi" 🔴

### 4. Career Profile
1. Klik **"Career Profile"** untuk melihat profil lengkap
2. Semua data dari analisis CV terintegrasi otomatis
3. Klik "Edit Profil" untuk memperbarui via CV Analyzer

---

## 🔧 Algoritma Pencocokan

Sistem job matching menggunakan algoritma skill-based scoring:

```
Match Score = (Required Skills Match × 70%) + (Preferred Skills Match × 30%)
```

- **Required Skills (70%)**: Skill wajib yang diminta lowongan
- **Preferred Skills (30%)**: Skill tambahan yang menjadi nilai plus
- Skor ≥ 70% = **Sangat Direkomendasikan** 🟢
- Skor 50-69% = **Direkomendasikan** 🔵
- Skor < 50% = **Perlu Peningkatan Skill** 🟡

---

## 🏢 Dataset Lowongan Kerja

Dataset berisi **20 lowongan kerja nyata** dari perusahaan teknologi dan korporasi besar Indonesia:

| Perusahaan | Posisi | Kategori |
|---|---|---|
| Tokopedia | Frontend Developer | Technology |
| Gojek | Backend Developer (Node.js) | Technology |
| BCA | Data Analyst | Data & Analytics |
| Shopee | UI/UX Designer | Design |
| Bukalapak | Data Scientist | Data & Analytics |
| OVO | Mobile Developer Android | Technology |
| Traveloka | Digital Marketing Specialist | Marketing |
| Tiket.com | Full Stack Developer | Technology |
| Grab | DevOps Engineer | Technology |
| GoTo Financial | Machine Learning Engineer | Data & Analytics |
| + 10 lainnya... | | |

---

## 🛠️ Teknologi

- **HTML5** — Struktur semantik & aksesibel
- **CSS3** — Custom properties, Grid, Flexbox, Responsive
- **Vanilla JavaScript (ES6+)** — Zero dependencies
- **JSON** — Dataset lowongan statis

---

## 📱 Responsivitas

| Breakpoint | Layout |
|---|---|
| ≥ 1100px | Full sidebar + 2-column grid |
| 900–1099px | Full sidebar + 1-column grid |
| 600–899px | Hamburger menu, full-width |
| < 600px | Mobile-optimized, stacked |

---

## 👨‍💻 Dikembangkan Untuk

Capstone Project — Machine Learning / AI
Semester 7, Universitas Indonesia

---

*CareerMatch AI — Membantu generasi muda Indonesia menemukan karier yang tepat* 🇮🇩
