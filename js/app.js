/**
 * CareerMatch AI — Core Application Logic
 * Vanilla JavaScript, no external dependencies
 */

'use strict';

// ============================================================
// STATE
// ============================================================
const APP = {
  currentPage: 'dashboard',
  candidateProfile: null,
  cvAnalysisResult: null,
  jobMatchResults: [],
  skillGapResult: null,
  jobs: [],
  filteredJobs: [],
  currentFilter: { search: '', category: 'all', level: 'all' },
};

// ============================================================
// SAMPLE / DEFAULT PROFILE
// ============================================================
const DEFAULT_PROFILE = {
  name: 'Andi Pratama',
  email: 'andi.pratama@email.com',
  phone: '+62 812-3456-7890',
  location: 'Jakarta, Indonesia',
  university: 'Universitas Indonesia',
  major: 'Teknik Informatika',
  gpa: '3.72',
  graduationYear: '2024',
  skills: ['JavaScript', 'Python', 'HTML', 'CSS', 'React', 'SQL', 'Git', 'REST API', 'Data Analysis'],
  experience: [
    {
      title: 'Frontend Developer Intern',
      company: 'Startup TechID',
      period: 'Jun 2023 – Des 2023',
      desc: 'Membangun UI komponen menggunakan React.js, berkolaborasi dengan tim backend untuk integrasi API.',
    },
    {
      title: 'Web Developer (Freelance)',
      company: 'Self-employed',
      period: 'Jan 2023 – Mei 2023',
      desc: 'Mengembangkan website untuk klien UMKM menggunakan HTML, CSS, dan JavaScript.',
    },
  ],
  education: [
    {
      degree: 'S1 Teknik Informatika',
      institution: 'Universitas Indonesia',
      period: '2020 – 2024',
      gpa: '3.72',
    },
  ],
  certifications: ['Google IT Support Certificate', 'Meta Front-End Developer Certificate'],
  languages: ['Bahasa Indonesia (Native)', 'English (Professional)'],
  summary:
    'Lulusan baru Teknik Informatika dengan pengalaman magang di industri teknologi. Memiliki keahlian dalam pengembangan web frontend dan pemrograman Python. Bersemangat untuk berkontribusi di perusahaan teknologi.',
};

// ============================================================
// UTILITY FUNCTIONS
// ============================================================
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function showToast(msg, type = 'info', duration = 3000) {
  const container = $('#toast-container');
  const icons = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; toast.style.transition = 'all .3s'; setTimeout(() => toast.remove(), 300); }, duration);
}

function animate(el, cls, duration = 500) {
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), duration);
}

function cap(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function logoColor(company) {
  const colors = { T: 'blue', G: 'teal', B: 'green', S: 'blue', O: 'teal', M: 'green', D: 'blue', I: 'teal', K: 'green', A: 'blue', U: 'teal', V: 'blue' };
  return colors[company[0]] || '';
}

function formatSalary(salary) { return salary || 'Kompetitif'; }

// ============================================================
// NAVIGATION
// ============================================================
function navigate(pageId) {
  if (APP.currentPage === pageId) return;

  $$('.page').forEach(p => p.classList.remove('active'));
  $$('.nav-item').forEach(n => { n.classList.remove('active'); n.removeAttribute('aria-current'); });

  const page = $(`#page-${pageId}`);
  const navItem = $(`.nav-item[data-page="${pageId}"]`);

  if (page) { page.classList.add('active'); APP.currentPage = pageId; }
  if (navItem) { navItem.classList.add('active'); navItem.setAttribute('aria-current', 'page'); }

  const titles = {
    dashboard: 'Dashboard',
    cv: 'CV Analyzer',
    jobs: 'Job Matching',
    skills: 'Skill Gap Analysis',
    profile: 'Career Profile',
  };
  const breadcrumbs = {
    dashboard: 'Beranda',
    cv: 'CV Analyzer',
    jobs: 'Job Matching',
    skills: 'Skill Gap',
    profile: 'Profil',
  };
  const topbarTitle = $('#topbar-title');
  if (topbarTitle) topbarTitle.textContent = titles[pageId] || '';

  const breadcrumbLabel = $('#breadcrumb-label');
  if (breadcrumbLabel) breadcrumbLabel.textContent = breadcrumbs[pageId] || '';

  // Update sidebar user display
  const profile = APP.candidateProfile || DEFAULT_PROFILE;
  const sidebarName = $('#sidebar-name');
  if (sidebarName) sidebarName.textContent = profile.name;

  // Close sidebar on mobile
  if (window.innerWidth <= 900) {
    $('.sidebar').classList.remove('open');
    const hamburger = $('#hamburger');
    if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
  }

  // Lazy-render on first visit
  if (pageId === 'jobs' && APP.jobMatchResults.length === 0 && APP.jobs.length > 0) {
    renderJobMatches();
  }
  if (pageId === 'skills' && !APP.skillGapResult) {
    runSkillGapAnalysis();
  }
  if (pageId === 'profile') {
    renderProfile();
  }
  if (pageId === 'dashboard') {
    renderDashboard();
  }
}

// ============================================================
// DATA LOADING
// ============================================================
async function loadJobs() {
  try {
    const res = await fetch('./data/jobs.json');
    APP.jobs = await res.json();
    APP.filteredJobs = [...APP.jobs];
    console.log(`Loaded ${APP.jobs.length} job vacancies.`);
  } catch (e) {
    console.error('Failed to load jobs.json — using fallback data', e);
    APP.jobs = FALLBACK_JOBS;
    APP.filteredJobs = [...FALLBACK_JOBS];
  }
}

// ============================================================
// SKILL MATCHING ENGINE
// ============================================================
const SKILL_ALIASES = {
  'js': 'JavaScript', 'javascript': 'JavaScript', 'es6': 'JavaScript',
  'ts': 'TypeScript', 'typescript': 'TypeScript',
  'reactjs': 'React', 'react.js': 'React', 'react': 'React',
  'vuejs': 'Vue.js', 'vue': 'Vue.js',
  'angularjs': 'Angular', 'angular': 'Angular',
  'nodejs': 'Node.js', 'node': 'Node.js', 'node.js': 'Node.js',
  'html5': 'HTML', 'html': 'HTML',
  'css3': 'CSS', 'css': 'CSS',
  'python3': 'Python', 'python': 'Python',
  'ml': 'Machine Learning', 'machine learning': 'Machine Learning',
  'dl': 'Deep Learning', 'deep learning': 'Deep Learning',
  'nlp': 'NLP',
  'sklearn': 'Scikit-learn', 'scikit-learn': 'Scikit-learn', 'scikit learn': 'Scikit-learn',
  'tensorflow': 'TensorFlow', 'tf': 'TensorFlow',
  'pytorch': 'PyTorch',
  'mysql': 'SQL', 'postgresql': 'SQL', 'sql': 'SQL', 'database': 'SQL',
  'mongodb': 'MongoDB', 'mongo': 'MongoDB',
  'git': 'Git', 'github': 'Git', 'gitlab': 'Git',
  'api': 'REST API', 'rest api': 'REST API', 'restful': 'REST API',
  'docker': 'Docker', 'kubernetes': 'Kubernetes', 'k8s': 'Kubernetes',
  'figma': 'Figma', 'adobe xd': 'Adobe XD',
  'android': 'Android', 'kotlin': 'Kotlin',
  'ios': 'iOS', 'swift': 'Swift',
  'aws': 'AWS', 'azure': 'Azure', 'gcp': 'GCP',
  'linux': 'Linux', 'bash': 'Linux',
  'communication': 'Communication', 'komunikasi': 'Communication',
  'leadership': 'Leadership',
  'excel': 'Excel', 'microsoft excel': 'Excel',
};

function normalizeSkill(skill) {
  const s = skill.toLowerCase().trim();
  return SKILL_ALIASES[s] || cap(s);
}

function extractSkillsFromText(text) {
  const known = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'Kotlin', 'Swift', 'Go', 'PHP', 'Ruby', 'C++', 'C#', 'Rust',
    'HTML', 'CSS', 'React', 'Vue.js', 'Angular', 'Node.js', 'Express', 'Django', 'Flask', 'Spring',
    'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Firebase', 'GraphQL',
    'Git', 'GitHub', 'Docker', 'Kubernetes', 'CI/CD', 'Linux', 'Bash',
    'AWS', 'Azure', 'GCP', 'Cloud Computing', 'Microservices',
    'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Scikit-learn', 'NLP',
    'Data Analysis', 'Statistics', 'Tableau', 'Power BI', 'Excel',
    'Figma', 'Adobe XD', 'UI Design', 'UX Design', 'Prototyping', 'Wireframing', 'User Research',
    'REST API', 'Android', 'iOS', 'React Native', 'Flutter',
    'Agile', 'Scrum', 'Jira', 'Trello', 'Project Management',
    'SEO', 'Digital Marketing', 'Content Writing', 'Social Media', 'Google Analytics',
    'Communication', 'Leadership', 'Team Work', 'Problem Solving',
    'Networking', 'Cybersecurity', 'Security Analysis', 'Penetration Testing',
    'Business Analysis', 'Financial Analysis', 'Accounting',
    'Software Testing', 'Manual Testing', 'Selenium', 'Postman',
    'Product Management', 'A/B Testing', 'OKR',
    'MVVM', 'MVC', 'Responsive Design', 'TypeScript',
  ];

  const textUpper = text.toUpperCase();
  const found = new Set();

  known.forEach(skill => {
    if (textUpper.includes(skill.toUpperCase())) {
      found.add(skill);
    }
  });

  // Also parse lines like "Skill: X, Y" or bullet points
  const lines = text.split(/[\n,;•\-\|]/);
  lines.forEach(line => {
    const trimmed = line.trim();
    if (trimmed.length < 40) {
      const normalized = normalizeSkill(trimmed);
      if (normalized.length > 2 && normalized.length < 30) {
        found.add(normalized);
      }
    }
  });

  return [...found].filter(s => s.length > 1);
}

// ── Structured education extractor ───────────────────────────
function extractEducation(text, uniInput, majorInput) {
  const results = [];

  const LEVEL_MAP = {
    S1: 'Sarjana (S1)', S2: 'Magister (S2)', S3: 'Doktor (S3)',
    D3: 'Diploma 3 (D3)', D4: 'Diploma 4 (D4)',
    Bachelor: 'Sarjana (S1)', Master: 'Magister (S2)',
    PhD: 'Doktor (S3)', Doktor: 'Doktor (S3)',
    Sarjana: 'Sarjana (S1)', Diploma: 'Diploma',
  };

  const UNI_LIST = [
    'Universitas Indonesia', 'Institut Teknologi Bandung', 'Universitas Gadjah Mada',
    'Institut Teknologi Sepuluh Nopember', 'Universitas Diponegoro', 'Universitas Padjadjaran',
    'Binus University', 'Universitas Telkom', 'Universitas Trisakti', 'Universitas Airlangga',
    'Universitas Brawijaya', 'Universitas Hasanuddin', 'Universitas Sebelas Maret',
  ];

  // Build entry from explicit form inputs first
  if (uniInput || majorInput) {
    let levelDetected = '';
    Object.keys(LEVEL_MAP).forEach(k => {
      if (new RegExp('\\b' + k + '\\b', 'i').test(text)) levelDetected = LEVEL_MAP[k];
    });
    const gpaMatch = text.match(/(?:ipk|gpa)[:\s]+([0-9]\.[0-9]{1,2})/i);
    const yearMatch = text.match(/(?:lulus|graduate|graduation|tahun|year)[:\s]*(20\d{2})/i)
      || text.match(/(20[12]\d)\s*[-–]\s*(20[12]\d|sekarang|present)/i);
    results.push({
      degree: (levelDetected ? levelDetected + ' ' : '') + (majorInput || '').trim(),
      institution: (uniInput || '').trim() || 'Tidak disebutkan',
      period: yearMatch ? yearMatch[0].replace(/(?:lulus|graduate|graduation|tahun|year)[:\s]*/i, '').trim() : '',
      gpa: gpaMatch ? gpaMatch[1] : '',
    });
    return results;
  }

  // Parse from free text
  const lines = text.split('\n');
  let currentEdu = null;

  lines.forEach(line => {
    const t = line.trim();
    if (!t) return;

    // Check for degree keyword
    let levelFound = '';
    Object.keys(LEVEL_MAP).forEach(k => {
      if (new RegExp('\\b' + k + '\\b', 'i').test(t)) levelFound = LEVEL_MAP[k];
    });

    // Check for university name
    let uniFound = '';
    UNI_LIST.forEach(u => {
      if (t.toLowerCase().includes(u.toLowerCase())) uniFound = u;
    });
    if (!uniFound && /universitas|institut|university|college|politeknik|sekolah tinggi/i.test(t)) {
      const m = t.match(/(?:universitas|institut|university|college|politeknik)[^,\n(]*/i);
      if (m) uniFound = m[0].trim();
    }

    const gpaMatch = t.match(/(?:ipk|gpa)[:\s]+([0-9]\.[0-9]{1,2})/i);
    const yearMatch = t.match(/(20[12]\d)\s*[-–]\s*(20[12]\d|sekarang|present)/i)
      || t.match(/(?:lulus|graduate)[:\s]*(20[12]\d)/i);

    if (levelFound || uniFound) {
      if (!currentEdu) currentEdu = { degree: '', institution: '', period: '', gpa: '' };
      if (levelFound && !currentEdu.degree) currentEdu.degree = levelFound;
      if (uniFound && !currentEdu.institution) currentEdu.institution = uniFound;
    }
    if (gpaMatch && currentEdu) currentEdu.gpa = gpaMatch[1];
    if (yearMatch && currentEdu) currentEdu.period = yearMatch[0];

    // Extract major from lines like "Teknik Informatika" after a university
    const MAJOR_KW = ['Informatika', 'Komputer', 'Matematika', 'Statistika', 'Ekonomi', 'Manajemen',
      'Akuntansi', 'Teknik', 'Desain', 'Komunikasi', 'Bisnis', 'Fisika', 'Kimia', 'Biologi'];
    if (currentEdu && !currentEdu.degree.includes(' ')) {
      MAJOR_KW.forEach(m => {
        if (t.toLowerCase().includes(m.toLowerCase()) && !currentEdu.degree.includes(m)) {
          currentEdu.degree += (currentEdu.degree ? ' ' : '') + m;
        }
      });
    }
  });

  if (currentEdu && (currentEdu.degree || currentEdu.institution)) {
    if (!currentEdu.degree) currentEdu.degree = 'Program Studi Tidak Terdeteksi';
    if (!currentEdu.institution) currentEdu.institution = 'Institusi Tidak Terdeteksi';
    results.push(currentEdu);
  }

  return results.length ? results : null; // null = not found
}

// ── Structured experience extractor ──────────────────────────
function extractExperience(text, expInput) {
  const results = [];

  // If structured form input provided, parse it line by line
  const sourceText = expInput || text;

  const EXP_KW = ['intern', 'magang', 'developer', 'analyst', 'engineer', 'manager', 'staff',
    'officer', 'assistant', 'freelance', 'konsultan', 'programmer', 'designer', 'researcher',
    'coordinator', 'supervisor', 'lead', 'head', 'specialist', 'consultant', 'architect'];

  const lines = sourceText.split('\n');

  lines.forEach(line => {
    const t = line.trim();
    if (!t || t.length < 8 || t.length > 120) return;

    const lc = t.toLowerCase();
    const hasExpKw = EXP_KW.some(kw => lc.includes(kw));
    if (!hasExpKw) return;

    // Skip lines that are just headers
    if (/^(pengalaman|experience|work|kerja|riwayat)$/i.test(t)) return;

    // Try to parse "Title at/di Company (Period)"
    let title = t, org = '', period = '';

    // Pattern: "Title - Company" or "Title at Company" or "Title di Company"
    const atMatch = t.match(/^(.+?)\s+(?:at|di|@|–|-)\s+(.+?)(?:\s+\((.+?)\))?$/i);
    if (atMatch) {
      title = atMatch[1].trim();
      org   = atMatch[2].trim();
      period = atMatch[3] ? atMatch[3].trim() : '';
    }

    // Extract year range if present
    if (!period) {
      const ym = t.match(/((?:Jan|Feb|Mar|Apr|Mei|Jun|Jul|Ags|Sep|Okt|Nov|Des)[a-z]*\.?\s*20\d{2})\s*[-–]\s*((?:Jan|Feb|Mar|Apr|Mei|Jun|Jul|Ags|Sep|Okt|Nov|Des)[a-z]*\.?\s*20\d{2}|[Ss]ekarang|[Pp]resent)/i)
        || t.match(/(20\d{2})\s*[-–]\s*(20\d{2}|[Ss]ekarang|[Pp]resent)/i);
      if (ym) period = ym[0];
    }

    // Remove period from title/org if it got included
    if (period) {
      title = title.replace(period, '').replace(/\(\s*\)/, '').trim();
      if (org) org = org.replace(period, '').replace(/\(\s*\)/, '').trim();
    }

    // Skip duplicates (same title+org)
    const key = (title + org).toLowerCase();
    if (!results.some(r => (r.title + r.org).toLowerCase() === key)) {
      results.push({ title, org, period, desc: '' });
    }
  });

  return results.length ? results.slice(0, 5) : null; // null = not found
}

// ── Candidate info extractor ──────────────────────────────────
function extractCandidateInfo(text, nameInput, emailInput, uniInput, majorInput) {
  const info = {
    name: nameInput || '',
    email: emailInput || '',
    phone: '',
    location: '',
    linkedin: '',
    portfolio: '',
  };

  if (!info.name) {
    // Try to find name from first line or "Nama:" pattern
    const nameMatch = text.match(/^(?:nama|name)[:\s]+(.+)/im)
      || text.match(/^([A-Z][a-z]+(?:\s[A-Z][a-z]+){1,3})\s*$/m);
    if (nameMatch) info.name = nameMatch[1].trim();
  }

  if (!info.email) {
    const emailMatch = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) info.email = emailMatch[0];
  }

  const phoneMatch = text.match(/(?:\+62|08)[0-9\-\s]{8,14}/);
  if (phoneMatch) info.phone = phoneMatch[0].replace(/\s/g, '');

  const locMatch = text.match(/(?:lokasi|location|domisili|alamat|kota|city)[:\s]+([^\n,]{3,40})/i)
    || text.match(/(?:Jakarta|Bandung|Surabaya|Yogyakarta|Medan|Semarang|Makassar|Bali|Depok|Bekasi|Tangerang)/i);
  if (locMatch) info.location = locMatch[1] ? locMatch[1].trim() : locMatch[0].trim();

  const liMatch = text.match(/linkedin\.com\/in\/([a-zA-Z0-9\-]+)/i);
  if (liMatch) info.linkedin = 'linkedin.com/in/' + liMatch[1];

  const portfolioMatch = text.match(/(?:github\.com|gitlab\.com|portfolio|behance\.net|dribbble\.com)\/([a-zA-Z0-9\-]+)/i);
  if (portfolioMatch) info.portfolio = portfolioMatch[0];

  return info;
}

// ============================================================
// MATCH SCORE CALCULATION
// ============================================================
function calculateMatchScore(candidateSkills, job) {
  const required = job.skills_required || [];
  const preferred = job.skills_preferred || [];
  const candidateNorm = candidateSkills.map(s => s.toLowerCase());

  let reqMatched = 0;
  let prefMatched = 0;
  const matchedSkills = [];
  const missingRequired = [];
  const missingPreferred = [];

  required.forEach(skill => {
    const matched = candidateNorm.some(cs =>
      cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs)
    );
    if (matched) { reqMatched++; matchedSkills.push(skill); }
    else missingRequired.push(skill);
  });

  preferred.forEach(skill => {
    const matched = candidateNorm.some(cs =>
      cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs)
    );
    if (matched) { prefMatched++; matchedSkills.push(skill); }
    else missingPreferred.push(skill);
  });

  const reqScore = required.length > 0 ? (reqMatched / required.length) * 70 : 70;
  const prefScore = preferred.length > 0 ? (prefMatched / preferred.length) * 30 : 0;
  const rawScore = reqScore + prefScore;
  const score = Math.min(99, Math.max(5, Math.round(rawScore)));

  return { score, matchedSkills, missingRequired, missingPreferred, reqMatched, totalRequired: required.length };
}

// ============================================================
// CV ANALYZER — ANALYSIS ENGINE
// ============================================================

/**
 * Classify extracted skills into categories for display.
 */
function categoriseSkills(skills) {
  const cats = {
    'Pemrograman': [],
    'Framework & Library': [],
    'Data & AI': [],
    'DevOps & Cloud': [],
    'Design & UX': [],
    'Tools & Platform': [],
    'Soft Skills': [],
  };
  skills.forEach(s => {
    const cat = getSkillCategoryForCV(s);
    cats[cat].push(s);
  });
  return Object.entries(cats)
    .filter(([, v]) => v.length > 0)
    .map(([label, items]) => ({ label, items }));
}

function getSkillCategoryForCV(skill) {
  const s = skill.toLowerCase();
  if (/python|javascript|typescript|java(?!script)|kotlin|swift|go\b|php|ruby|c\+\+|c#|rust|sql|bash|r\b/.test(s)) return 'Pemrograman';
  if (/react|vue|angular|node|express|django|flask|spring|tensorflow|pytorch|scikit|next\.?js|laravel|rails/.test(s)) return 'Framework & Library';
  if (/machine learning|deep learning|data analysis|statistics|nlp|tableau|power bi|spark|pandas|numpy/.test(s)) return 'Data & AI';
  if (/docker|kubernetes|aws|azure|gcp|cloud|ci\/cd|linux|terraform|ansible|jenkins/.test(s)) return 'DevOps & Cloud';
  if (/figma|adobe|ui design|ux design|wireframe|prototyp|user research|sketch/.test(s)) return 'Design & UX';
  if (/git|jira|trello|postman|selenium|excel|word|notion|slack|agile|scrum/.test(s)) return 'Tools & Platform';
  return 'Soft Skills';
}

/**
 * 5-dimension CV scoring engine.
 * Returns { total, dimensions: [{label, score, max, pct}] }
 */
function scoreCVDimensions(text, skills, education, experience, candidateInfo) {
  const dims = [];

  // 1. Kelengkapan Kontak (20 pts)
  let contact = 0;
  if (candidateInfo.name && candidateInfo.name.length > 2) contact += 7;
  if (candidateInfo.email) contact += 6;
  if (candidateInfo.phone) contact += 4;
  if (candidateInfo.linkedin || candidateInfo.portfolio) contact += 3;
  dims.push({ label: 'Kelengkapan Kontak', score: contact, max: 20 });

  // 2. Pendidikan (20 pts)
  let edu = 0;
  if (education && education.length > 0) {
    edu += 10;
    if (education[0].institution && education[0].institution !== 'Tidak disebutkan') edu += 5;
    if (education[0].gpa) edu += 3;
    if (education[0].period) edu += 2;
  }
  dims.push({ label: 'Pendidikan', score: edu, max: 20 });

  // 3. Pengalaman Kerja (25 pts)
  let exp = 0;
  if (experience && experience.length > 0) {
    exp += Math.min(experience.length * 8, 20);
    const hasOrg = experience.some(e => e.org);
    if (hasOrg) exp += 3;
    const hasPeriod = experience.some(e => e.period);
    if (hasPeriod) exp += 2;
  }
  dims.push({ label: 'Pengalaman Kerja', score: Math.min(exp, 25), max: 25 });

  // 4. Skill & Keahlian (25 pts)
  let sk = 0;
  if (skills.length >= 12) sk = 25;
  else if (skills.length >= 8) sk = 20;
  else if (skills.length >= 5) sk = 14;
  else if (skills.length >= 3) sk = 8;
  else sk = 3;
  dims.push({ label: 'Skill & Keahlian', score: sk, max: 25 });

  // 5. Kelengkapan Konten (10 pts)
  let content = 0;
  if (/profil|ringkasan|summary|objective|about/i.test(text)) content += 4;
  if (/sertifikat|certificate|certification/i.test(text)) content += 3;
  if (/organisasi|volunteer|komunitas|project|proyek/i.test(text)) content += 3;
  dims.push({ label: 'Kelengkapan Konten', score: content, max: 10 });

  const total = Math.min(95, dims.reduce((sum, d) => sum + d.score, 0));
  return {
    total,
    dimensions: dims.map(d => ({
      ...d,
      pct: Math.round((d.score / d.max) * 100),
    })),
  };
}

/**
 * Identify strengths from CV data — only report what actually exists.
 */
function detectStrengths(text, skills, education, experience, candidateInfo) {
  const strengths = [];

  if (skills.length >= 8) {
    strengths.push({ title: `${skills.length} skill teridentifikasi`, desc: 'Jumlah skill yang solid memberi sinyal positif kepada rekruter tentang keluasan kompetensi teknis Anda.', type: 'green' });
  }
  if (education && education.length > 0 && education[0].institution !== 'Tidak disebutkan') {
    const gpaText = education[0].gpa ? ` dengan IPK ${education[0].gpa}` : '';
    strengths.push({ title: `Latar belakang pendidikan jelas${gpaText}`, desc: `${education[0].degree || 'Pendidikan'} di ${education[0].institution} tercantum dengan baik.`, type: 'green' });
  }
  if (experience && experience.length >= 2) {
    strengths.push({ title: `${experience.length} pengalaman kerja/magang`, desc: 'Memiliki beberapa pengalaman menunjukkan track record yang meyakinkan bagi perekrut.', type: 'green' });
  } else if (experience && experience.length === 1) {
    strengths.push({ title: 'Ada pengalaman kerja/magang', desc: 'Pengalaman awal yang solid — pastikan deskripsikan pencapaian secara kuantitatif.', type: 'green' });
  }
  if (candidateInfo.linkedin || candidateInfo.portfolio) {
    strengths.push({ title: 'Terdapat profil online (LinkedIn/Portfolio)', desc: 'Mencantumkan LinkedIn atau portfolio memperkuat kredibilitas dan memudahkan rekruter melakukan verifikasi.', type: 'green' });
  }
  if (/sertifikat|certificate|certification/i.test(text)) {
    strengths.push({ title: 'Memiliki sertifikasi', desc: 'Sertifikasi profesional membuktikan kompetensi secara independen dan meningkatkan daya saing.', type: 'green' });
  }
  if (/organisasi|volunteer|komunitas/i.test(text)) {
    strengths.push({ title: 'Aktif berorganisasi / volunteer', desc: 'Keterlibatan di luar akademik menunjukkan soft skill kepemimpinan dan kerja sama tim.', type: 'green' });
  }

  return strengths.slice(0, 4);
}

/**
 * Identify concrete improvement areas — only where data is actually lacking.
 */
function detectImprovements(text, skills, education, experience, candidateInfo) {
  const items = [];

  if (!candidateInfo.phone) {
    items.push({ title: 'Nomor telepon belum ada', desc: 'Tambahkan nomor WhatsApp/telepon aktif agar rekruter mudah menghubungi Anda secara langsung.', type: 'orange' });
  }
  if (!candidateInfo.linkedin && !candidateInfo.portfolio) {
    items.push({ title: 'Tidak ada LinkedIn atau portfolio', desc: 'Cantumkan URL LinkedIn dan/atau GitHub/portfolio untuk memperkuat profil profesional Anda.', type: 'orange' });
  }
  if (!/profil|ringkasan|summary|objective|about/i.test(text)) {
    items.push({ title: 'Tidak ada ringkasan profil', desc: 'Tambahkan "Professional Summary" 2-3 kalimat di bagian atas CV yang merangkum siapa Anda dan apa yang Anda tawarkan.', type: 'orange' });
  }
  if (skills.length < 5) {
    items.push({ title: `Hanya ${skills.length} skill terdeteksi`, desc: 'CV ideal mencantumkan 8-12 skill relevan. Pastikan skill teknis dan tools yang Anda kuasai semua tertulis.', type: 'red' });
  }
  if (!experience || experience.length === 0) {
    items.push({ title: 'Tidak ada pengalaman terdeteksi', desc: 'Tambahkan pengalaman magang, proyek mahasiswa, freelance, atau kepanitiaan yang relevan dengan bidang yang dituju.', type: 'red' });
  }
  if (experience && experience.length > 0 && !experience.some(e => e.period)) {
    items.push({ title: 'Periode pengalaman tidak jelas', desc: 'Cantumkan periode kerja (bulan/tahun mulai – selesai) untuk setiap pengalaman agar timeline karier mudah dibaca.', type: 'orange' });
  }
  if (!education || education.length === 0) {
    items.push({ title: 'Informasi pendidikan tidak lengkap', desc: 'Pastikan nama institusi, jurusan, dan tahun lulus tercantum dengan jelas di bagian pendidikan.', type: 'orange' });
  }
  if (!/sertifikat|certificate|certification/i.test(text)) {
    items.push({ title: 'Belum ada sertifikasi', desc: 'Pertimbangkan menambahkan sertifikasi online (Google, Meta, AWS, Dicoding) untuk meningkatkan daya saing sebagai fresh graduate.', type: 'orange' });
  }
  if (text.length > 0 && text.length < 400) {
    items.push({ title: 'Konten CV masih terlalu singkat', desc: 'CV ideal 1-2 halaman penuh. Tambahkan deskripsi pencapaian kuantitatif untuk setiap pengalaman.', type: 'red' });
  }

  return items.slice(0, 5);
}

/**
 * Generate actionable, context-aware recommendations.
 */
function generateCVRecommendations(text, skills, experience, candidateInfo) {
  const recs = [];
  const hasExp = experience && experience.length > 0;
  const techSkills = skills.filter(s => !/communication|leadership|teamwork|problem/i.test(s));
  const hasTech = techSkills.length > 0;

  // Rec 1 — always relevant: quantify achievements
  if (hasExp) {
    recs.push({
      title: 'Kuantifikasi pencapaian di setiap pengalaman',
      desc: 'Ubah deskripsi umum menjadi fakta terukur. Contoh: "Meningkatkan performa halaman 40%", "Membangun fitur untuk 10.000+ pengguna", atau "Mengurangi bug regresi 30%."',
      tags: ['Dampak Terukur', 'Action Verbs', 'Angka & Metrik'],
    });
  }

  // Rec 2 — keyword optimisation
  recs.push({
    title: 'Sesuaikan keyword CV dengan deskripsi lowongan',
    desc: 'Baca setiap job description dan pastikan skill, tools, serta kata kunci yang mereka minta juga ada di CV Anda. ATS (Applicant Tracking System) akan memfilter CV berdasarkan keyword.',
    tags: ['ATS Optimization', 'Keyword Matching', 'Job Description'],
  });

  // Rec 3 — based on skill gaps
  if (hasTech && techSkills.length < 8) {
    const suggest = techSkills.some(s => /javascript|python|react/i.test(s))
      ? 'TypeScript, Docker, dan cloud platform (AWS/GCP)'
      : 'Python, SQL, dan tools analitik data';
    recs.push({
      title: `Perluas skill teknis — tambahkan ${suggest}`,
      desc: 'Skill-skill ini paling sering diminta di lowongan entry-level Indonesia. Ikuti kursus di Dicoding, Coursera, atau Udemy untuk membuktikan kompetensi.',
      tags: ['Upskilling', 'Dicoding', 'Coursera'],
    });
  }

  // Rec 4 — portfolio / GitHub
  if (!candidateInfo.portfolio && !candidateInfo.linkedin) {
    recs.push({
      title: 'Buat portfolio digital dan aktifkan LinkedIn',
      desc: 'Upload 2-3 proyek nyata ke GitHub dan buat halaman portfolio sederhana. Profil LinkedIn yang lengkap meningkatkan peluang ditemukan oleh rekruter secara organik.',
      tags: ['GitHub', 'LinkedIn', 'Portfolio'],
    });
  } else if (!candidateInfo.portfolio) {
    recs.push({
      title: 'Tambahkan link GitHub atau portfolio ke CV',
      desc: 'Rekruter tech selalu memeriksa portfolio. Pastikan proyek-proyek Anda di GitHub memiliki README yang baik dan demo yang dapat diakses.',
      tags: ['GitHub', 'Portfolio', 'README'],
    });
  }

  // Rec 5 — if no experience
  if (!hasExp) {
    recs.push({
      title: 'Bangun pengalaman melalui proyek dan magang',
      desc: 'Daftar program magang (Kampus Merdeka, Magang Mandiri), ikuti hackathon, atau buat proyek pribadi. Pengalaman nyata jauh lebih kuat dari nilai akademik semata.',
      tags: ['Magang', 'Kampus Merdeka', 'Hackathon'],
    });
  }

  // Rec 6 — format & readability
  recs.push({
    title: 'Gunakan format CV yang bersih dan ATS-friendly',
    desc: 'Hindari tabel kompleks, gambar berlebihan, atau kolom ganda. Gunakan font standar (Calibri, Arial), bullet points, dan pastikan CV dalam format PDF sebelum dikirim.',
    tags: ['Format PDF', 'Readability', 'ATS-Friendly'],
  });

  return recs.slice(0, 5);
}

/**
 * Main analysis orchestrator.
 */
function analyzeCVFull(text, nameInput, emailInput, uniInput, majorInput, skillsInput, expInput) {
  // 1. Extract structured data
  const candidateInfo = extractCandidateInfo(text, nameInput, emailInput, uniInput, majorInput);
  const education = extractEducation(text, uniInput, majorInput);
  const experience = extractExperience(text, expInput);

  // 2. Extract skills — form input takes priority, supplement from text
  let skills = extractSkillsFromText(text);
  if (skillsInput) {
    const formSkills = skillsInput.split(/[,\n;]/).map(s => s.trim()).filter(s => s.length > 1);
    skills = [...new Set([...formSkills, ...skills])];
  }

  // 3. Score with 5 dimensions
  const scoring = scoreCVDimensions(text, skills, education, experience, candidateInfo);

  // 4. Categorise skills
  const skillCategories = categoriseSkills(skills);

  // 5. Detect strengths and improvement areas
  const strengths = detectStrengths(text, skills, education, experience, candidateInfo);
  const improvements = detectImprovements(text, skills, education, experience, candidateInfo);

  // 6. Generate actionable recommendations
  const recommendations = generateCVRecommendations(text, skills, experience, candidateInfo);

  return {
    candidateInfo,
    education,
    experience,
    skills,
    skillCategories,
    scoring,
    strengths,
    improvements,
    recommendations,
  };
}

function runCVAnalysis() {
  const textInput    = $('#cv-text-input').value.trim();
  const nameInput    = $('#cv-name-input').value.trim();
  const emailInput   = $('#cv-email-input').value.trim();
  const uniInput     = $('#cv-uni-input').value.trim();
  const majorInput   = $('#cv-major-input').value.trim();
  const skillsInput  = $('#cv-skills-input').value.trim();
  const expInput     = $('#cv-exp-input').value.trim();

  // Build combined text corpus for extraction
  let combinedText = textInput;
  if (skillsInput)  combinedText += '\n' + skillsInput;
  if (expInput)     combinedText += '\n' + expInput;
  if (uniInput)     combinedText += '\nUniversitas: ' + uniInput;
  if (majorInput)   combinedText += '\nJurusan: ' + majorInput;
  if (nameInput)    combinedText += '\nNama: ' + nameInput;
  if (emailInput)   combinedText += '\nEmail: ' + emailInput;

  const hasAnyInput = nameInput || emailInput || uniInput || skillsInput || expInput || textInput;
  if (!hasAnyInput) {
    showToast('Masukkan CV atau isi form profil terlebih dahulu!', 'warning');
    return;
  }

  // Loading state
  const btn = $('#analyze-btn');
  btn.disabled = true;
  btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:7px"><span class="spinner" style="width:16px;height:16px;border-width:2px;margin:0"></span> Menganalisis...</span>`;

  setTimeout(() => {
    const result = analyzeCVFull(combinedText, nameInput, emailInput, uniInput, majorInput, skillsInput, expInput);

    APP.cvAnalysisResult = result;

    // Update candidate profile
    APP.candidateProfile = {
      ...(APP.candidateProfile || DEFAULT_PROFILE),
      name:       result.candidateInfo.name     || APP.candidateProfile?.name     || DEFAULT_PROFILE.name,
      email:      result.candidateInfo.email    || APP.candidateProfile?.email    || DEFAULT_PROFILE.email,
      phone:      result.candidateInfo.phone    || APP.candidateProfile?.phone    || '',
      location:   result.candidateInfo.location || APP.candidateProfile?.location || DEFAULT_PROFILE.location,
      university: uniInput  || APP.candidateProfile?.university || DEFAULT_PROFILE.university,
      major:      majorInput || APP.candidateProfile?.major     || DEFAULT_PROFILE.major,
      skills: result.skills,
      education: result.education
        ? result.education.map(e => ({ degree: e.degree, institution: e.institution, period: e.period, gpa: e.gpa }))
        : APP.candidateProfile?.education || DEFAULT_PROFILE.education,
      experience: result.experience
        ? result.experience.map(e => ({ title: e.title, company: e.org || '—', period: e.period, desc: e.desc }))
        : APP.candidateProfile?.experience || DEFAULT_PROFILE.experience,
      summary: APP.candidateProfile?.summary || DEFAULT_PROFILE.summary,
      certifications: APP.candidateProfile?.certifications || DEFAULT_PROFILE.certifications,
      languages: APP.candidateProfile?.languages || DEFAULT_PROFILE.languages,
    };

    // Reset downstream analyses
    APP.jobMatchResults = [];
    APP.skillGapResult = null;

    renderCVResults(result);
    updateDashboardAfterAnalysis();
    updateNavBadges();

    btn.disabled = false;
    btn.innerHTML = `🔍 Analisis CV`;
    showToast(`Analisis selesai — skor CV: ${result.scoring.total}%`, 'success');
  }, 1400);
}

// ── Render helpers ────────────────────────────────────────────

function _noData(msg = 'Tidak terdeteksi dari input') {
  return `<div class="cv-no-data"><span>⚠️</span>${msg}</div>`;
}

function renderCVResults(result) {
  // Show the results container
  const container = $('#cv-results-container');
  if (!container) return;
  container.style.display = 'block';
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // ── 0. Score header ──────────────────────────────────────
  const scoreHeader = $('#cv-score-header');
  if (scoreHeader) {
    const { total, dimensions } = result.scoring;
    const scoreColor = total >= 75 ? 'var(--success)' : total >= 55 ? 'var(--blue)' : total >= 35 ? 'var(--warning)' : 'var(--danger)';
    const scoreLabel = total >= 75 ? 'Sangat Baik' : total >= 55 ? 'Baik' : total >= 35 ? 'Perlu Perbaikan' : 'Perlu Banyak Perbaikan';
    const badgeClass = total >= 75 ? 'badge-green' : total >= 55 ? 'badge-blue' : total >= 35 ? 'badge-yellow' : 'badge-red';

    scoreHeader.style.setProperty('--score-pct', `${total}%`);
    scoreHeader.innerHTML = `
      <div class="cv-score-left">
        <div class="cv-score-mini" style="--score-pct:${total}%">
          <span class="score-num" style="color:${scoreColor}">${total}%</span>
        </div>
        <div class="cv-score-meta">
          <div class="s-title">CV Score: <span class="badge ${badgeClass}">${scoreLabel}</span></div>
          <div class="s-sub" style="margin-top:6px">Berdasarkan 5 dimensi penilaian. Perbaiki area yang mendapat skor rendah untuk meningkatkan daya saing CV Anda.</div>
        </div>
      </div>
      <div class="cv-score-dims">
        ${dimensions.map(d => `
          <div class="score-dim-row">
            <span class="score-dim-label">${d.label}</span>
            <div class="score-dim-bar">
              <div class="progress-bar" style="height:5px">
                <div class="progress-fill" style="width:${d.pct}%;background:${d.pct >= 70 ? 'var(--success)' : d.pct >= 40 ? 'var(--blue)' : 'var(--warning)'}"></div>
              </div>
            </div>
            <span class="score-dim-val" style="color:${d.pct >= 70 ? 'var(--success)' : d.pct >= 40 ? 'var(--blue)' : 'var(--warning)'}">${d.score}/${d.max}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  // ── 1. Informasi Kandidat ────────────────────────────────
  const infoEl = $('#cv-info-body');
  if (infoEl) {
    const c = result.candidateInfo;
    const rows = [
      { label: 'Nama',       val: c.name,      icon: '👤' },
      { label: 'Email',      val: c.email,     icon: '📧' },
      { label: 'Telepon',    val: c.phone,     icon: '📱' },
      { label: 'Lokasi',     val: c.location,  icon: '📍' },
      { label: 'LinkedIn',   val: c.linkedin,  icon: '🔗' },
      { label: 'Portfolio',  val: c.portfolio, icon: '💻' },
    ];
    infoEl.innerHTML = rows.map(r => `
      <div class="cv-info-row">
        <span class="ir-label">${r.icon} ${r.label}</span>
        <span class="ir-val ${r.val ? '' : 'empty'}">${r.val || '—'}</span>
      </div>
    `).join('');
  }

  // ── 2. Pendidikan ────────────────────────────────────────
  const eduEl = $('#cv-edu-body');
  if (eduEl) {
    if (!result.education || result.education.length === 0) {
      eduEl.innerHTML = _noData('Pendidikan tidak terdeteksi. Tambahkan nama universitas dan jurusan.');
    } else {
      eduEl.innerHTML = result.education.map(e => `
        <div class="cv-edu-item">
          <div class="e-degree">${e.degree || 'Program Studi Tidak Disebutkan'}</div>
          <div class="e-inst">${e.institution || '—'}</div>
          <div class="e-meta">
            ${e.period ? `<span>📅 ${e.period}</span>` : ''}
            ${e.gpa ? `<span class="e-gpa">🎯 IPK ${e.gpa}</span>` : ''}
          </div>
        </div>
      `).join('');
    }
    // Update count badge
    const eduCount = $('#cv-edu-count');
    if (eduCount) eduCount.textContent = result.education ? result.education.length : 0;
  }

  // ── 3. Pengalaman Kerja ──────────────────────────────────
  const expEl = $('#cv-exp-body');
  if (expEl) {
    if (!result.experience || result.experience.length === 0) {
      expEl.innerHTML = _noData('Pengalaman kerja tidak terdeteksi. Tambahkan magang, proyek, atau pekerjaan freelance.');
    } else {
      expEl.innerHTML = result.experience.map(e => `
        <div class="cv-exp-item">
          <div class="x-title">${e.title}</div>
          ${e.org ? `<div class="x-org">${e.org}</div>` : ''}
          ${e.period ? `<div class="x-period">📅 ${e.period}</div>` : ''}
        </div>
      `).join('');
    }
    const expCount = $('#cv-exp-count');
    if (expCount) expCount.textContent = result.experience ? result.experience.length : 0;
  }

  // ── 4. Skill & Keahlian ──────────────────────────────────
  const skillEl = $('#cv-skill-body');
  if (skillEl) {
    if (!result.skillCategories || result.skillCategories.length === 0) {
      skillEl.innerHTML = _noData('Skill tidak terdeteksi. Isi bagian "Skill & Keahlian" di form.');
    } else {
      skillEl.innerHTML = result.skillCategories.map(cat => `
        <div style="margin-bottom:14px">
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.7px;margin-bottom:7px">${cat.label}</div>
          <div class="skill-tags">${cat.items.map(s => `<span class="skill-tag">${s}</span>`).join('')}</div>
        </div>
      `).join('');
    }
    const skillCount = $('#cv-skill-count');
    if (skillCount) skillCount.textContent = result.skills.length;
  }

  // ── 5. Kekuatan CV ───────────────────────────────────────
  const strengthEl = $('#cv-strength-body');
  if (strengthEl) {
    if (!result.strengths || result.strengths.length === 0) {
      strengthEl.innerHTML = _noData('Belum cukup data untuk mengidentifikasi kekuatan. Lengkapi form terlebih dahulu.');
    } else {
      strengthEl.innerHTML = result.strengths.map(s => `
        <div class="cv-strength-item">
          <div class="st-dot ${s.type}"></div>
          <div>
            <div class="st-title">${s.title}</div>
            <div class="st-desc">${s.desc}</div>
          </div>
        </div>
      `).join('');
    }
    const strCount = $('#cv-strength-count');
    if (strCount) strCount.textContent = result.strengths.length;
  }

  // ── 6. Area Perbaikan ────────────────────────────────────
  const improveEl = $('#cv-improve-body');
  if (improveEl) {
    if (!result.improvements || result.improvements.length === 0) {
      improveEl.innerHTML = `<div class="cv-no-data"><span>✅</span>Tidak ada area perbaikan kritis yang teridentifikasi.</div>`;
    } else {
      improveEl.innerHTML = result.improvements.map(item => `
        <div class="cv-strength-item">
          <div class="st-dot ${item.type}"></div>
          <div>
            <div class="st-title">${item.title}</div>
            <div class="st-desc">${item.desc}</div>
          </div>
        </div>
      `).join('');
    }
    const impCount = $('#cv-improve-count');
    if (impCount) impCount.textContent = result.improvements.length;
  }

  // ── 7. Rekomendasi Aksi ──────────────────────────────────
  const recEl = $('#cv-rec-body');
  if (recEl) {
    recEl.innerHTML = result.recommendations.map((r, i) => `
      <div class="cv-rec-item">
        <div class="r-num">${i + 1}</div>
        <div>
          <div class="r-title">${r.title}</div>
          <div class="r-desc">${r.desc}</div>
          <div class="r-tags">${r.tags.map(t => `<span class="badge badge-blue">${t}</span>`).join('')}</div>
        </div>
      </div>
    `).join('');
  }
}

// ============================================================
// JOB MATCHING
// ============================================================
function runJobMatches() {
  const profile = APP.candidateProfile || DEFAULT_PROFILE;
  const skills = profile.skills || DEFAULT_PROFILE.skills;

  const scored = APP.jobs.map(job => {
    const match = calculateMatchScore(skills, job);
    return { ...job, ...match };
  });

  scored.sort((a, b) => b.score - a.score);
  APP.jobMatchResults = scored;
  APP.filteredJobs = scored;
  return scored;
}

function renderJobMatches() {
  if (APP.jobMatchResults.length === 0) {
    APP.jobMatchResults = runJobMatches();
    APP.filteredJobs = [...APP.jobMatchResults];
  }
  applyJobFilters();
}

function applyJobFilters() {
  const { search, category, level } = APP.currentFilter;
  let list = [...APP.jobMatchResults];

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(j =>
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q) ||
      (j.skills_required || []).some(s => s.toLowerCase().includes(q))
    );
  }

  if (category !== 'all') {
    list = list.filter(j => j.category === category);
  }

  if (level !== 'all') {
    list = list.filter(j => j.level === level);
  }

  APP.filteredJobs = list;
  renderJobList(list);
  const jobCountEl = $('#job-count');
  if (jobCountEl) jobCountEl.textContent = list.length;
}

function renderJobList(jobs) {
  const container = $('#job-list');
  if (!container) return;

  if (jobs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🔍</div>
        <h3>Tidak ada lowongan ditemukan</h3>
        <p>Coba ubah filter pencarian atau tambahkan lebih banyak skill ke profil Anda.</p>
        <button class="btn btn-primary" onclick="clearJobFilters()">Reset Filter</button>
      </div>
    `;
    return;
  }

  const topFive = APP.jobMatchResults.slice(0, 5);
  const topFiveIds = new Set(topFive.map(j => j.id));

  container.innerHTML = jobs.map((job) => {
    const rank = APP.jobMatchResults.findIndex(j => j.id === job.id) + 1;
    const isTop = topFiveIds.has(job.id);
    const rankClass = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : rank === 3 ? 'rank-3' : 'rank-other';
    const scoreColor = job.score >= 70 ? 'var(--success)' : job.score >= 50 ? 'var(--blue)' : 'var(--warning)';

    return `
      <div class="job-card ${isTop ? 'highlighted' : ''}" onclick="openJobDetail('${job.id}')" role="listitem">
        <div class="job-card-header">
          <div class="job-logo ${logoColor(job.company)}">${job.company[0]}</div>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="job-title">${job.title}</div>
              ${isTop ? `<span class="badge badge-blue">Top ${rank}</span>` : ''}
            </div>
            <div class="job-company">${job.company}</div>
          </div>
          <div class="rank-badge ${rankClass}" style="flex-shrink:0">#${rank}</div>
        </div>

        <div class="job-meta">
          <div class="job-meta-item">📍 ${job.location}</div>
          <div class="job-meta-item">💼 ${job.type}</div>
          <div class="job-meta-item">🎯 ${job.level}</div>
          <div class="job-meta-item">📂 ${job.category}</div>
        </div>

        <div class="skill-tags" style="margin-top:10px">
          ${(job.skills_required || []).slice(0, 5).map(s => {
            const isMatched = (APP.candidateProfile?.skills || DEFAULT_PROFILE.skills).some(cs =>
              cs.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(cs.toLowerCase())
            );
            return `<span class="skill-tag ${isMatched ? 'matched' : 'missing'}">${s}</span>`;
          }).join('')}
          ${(job.skills_required || []).length > 5 ? `<span class="skill-tag">+${job.skills_required.length - 5} lainnya</span>` : ''}
        </div>

        <div class="match-score-bar">
          <div class="match-score-label">
            <span class="m-label">Kecocokan Profil</span>
            <span class="m-pct" style="color:${scoreColor}">${job.score}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${job.score}%;background:${scoreColor}"></div>
          </div>
          <div class="match-footer">
            <span>✅ ${job.reqMatched}/${job.totalRequired} skill utama terpenuhi</span>
            ${job.score >= 60 ? '<span style="color:var(--success);font-weight:700;margin-left:4px">· Sangat Direkomendasikan</span>' : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function clearJobFilters() {
  $('#job-search').value = '';
  $('#job-category').value = 'all';
  $('#job-level').value = 'all';
  APP.currentFilter = { search: '', category: 'all', level: 'all' };
  applyJobFilters();
}

function openJobDetail(jobId) {
  const job = APP.jobs.find(j => j.id === jobId);
  if (!job) return;

  const match = calculateMatchScore(
    (APP.candidateProfile?.skills || DEFAULT_PROFILE.skills),
    job
  );

  const panel = $('#job-detail-panel');
  const overlay = $('#overlay');
  const panelBody = $('#panel-body');

  const scoreColor = match.score >= 70 ? 'var(--success)' : match.score >= 50 ? 'var(--blue)' : 'var(--warning)';

  panel.querySelector('.panel-header').innerHTML = `
    <button class="panel-close" onclick="closeJobDetail()">✕</button>
    <div style="display:flex;align-items:center;gap:14px;margin-top:4px">
      <div class="job-logo ${logoColor(job.company)}" style="width:50px;height:50px;font-size:22px;border-radius:12px">${job.company[0]}</div>
      <div>
        <div style="font-size:17px;font-weight:800;margin-bottom:2px">${job.title}</div>
        <div style="font-size:13px;opacity:.8">${job.company} · ${job.location}</div>
      </div>
    </div>
    <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
      <span class="badge badge-blue">${job.type}</span>
      <span class="badge badge-navy">${job.level}</span>
      <span class="badge badge-green">${job.category}</span>
    </div>
  `;

  panelBody.innerHTML = `
    <div class="detail-section">
      <div style="background:var(--bg);border-radius:var(--radius-sm);padding:16px;margin-bottom:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <span style="font-size:14px;font-weight:700">Kecocokan Profil Anda</span>
          <span style="font-size:22px;font-weight:800;color:${scoreColor}">${match.score}%</span>
        </div>
        <div class="progress-bar" style="height:10px"><div class="progress-fill" style="width:${match.score}%;background:${scoreColor}"></div></div>
        <div style="margin-top:8px;font-size:12px;color:var(--text-muted)">
          ${match.reqMatched} dari ${match.totalRequired} skill utama terpenuhi
        </div>
      </div>

      <div style="font-size:13px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Mengapa Direkomendasikan?</div>
      <div style="background:var(--success-bg);border-radius:var(--radius-sm);padding:12px;margin-bottom:8px">
        <div style="font-size:13px;font-weight:600;color:var(--success);margin-bottom:6px">✅ Skill yang Anda Kuasai (${match.matchedSkills.length})</div>
        <div class="skill-tags">${match.matchedSkills.length ? match.matchedSkills.map(s => `<span class="skill-tag matched">${s}</span>`).join('') : '<span style="font-size:12px;color:var(--text-muted)">-</span>'}</div>
      </div>
      ${match.missingRequired.length ? `
        <div style="background:var(--danger-bg);border-radius:var(--radius-sm);padding:12px">
          <div style="font-size:13px;font-weight:600;color:var(--danger);margin-bottom:6px">❌ Skill yang Perlu Dipelajari (${match.missingRequired.length})</div>
          <div class="skill-tags">${match.missingRequired.map(s => `<span class="skill-tag missing">${s}</span>`).join('')}</div>
        </div>
      ` : ''}
    </div>

    <div class="detail-section">
      <h4>Deskripsi Pekerjaan</h4>
      <p style="font-size:14px;color:var(--text-mid);line-height:1.6">${job.description}</p>
    </div>

    <div class="detail-section">
      <h4>Gaji</h4>
      <div style="font-size:15px;font-weight:700;color:var(--navy)">${formatSalary(job.salary)}</div>
    </div>

    <div class="detail-section">
      <h4>Persyaratan</h4>
      <ul class="req-list extracted-list">
        ${(job.requirements || []).map(r => `<li>${r}</li>`).join('')}
      </ul>
    </div>

    <div class="detail-section">
      <h4>Skill yang Dibutuhkan</h4>
      <div class="skill-tags" style="margin-bottom:12px">
        ${(job.skills_required || []).map(s => {
          const isMatch = (APP.candidateProfile?.skills || DEFAULT_PROFILE.skills)
            .some(cs => cs.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(cs.toLowerCase()));
          return `<span class="skill-tag ${isMatch ? 'matched' : 'missing'}">${s}</span>`;
        }).join('')}
      </div>
      ${job.skills_preferred?.length ? `
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;font-weight:600">Skill Tambahan (Nilai Plus):</div>
        <div class="skill-tags">${job.skills_preferred.map(s => `<span class="skill-tag partial">${s}</span>`).join('')}</div>
      ` : ''}
    </div>

    <div class="detail-section">
      <h4>Keuntungan & Benefit</h4>
      <div class="skill-tags">${(job.benefits || []).map(b => `<span class="skill-tag" style="background:#f0f9ff;color:var(--navy);border-color:#bae6fd">${b}</span>`).join('')}</div>
    </div>

    <div style="padding-top:16px;border-top:1px solid var(--border)">
      <button class="btn btn-primary btn-full btn-lg" onclick="showToast('Fitur apply akan segera tersedia! 🚀','info')">
        🚀 Lamar Sekarang
      </button>
      <button class="btn btn-secondary btn-full" style="margin-top:8px" onclick="closeJobDetail()">
        Tutup
      </button>
    </div>
  `;

  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden', 'false');
}

function closeJobDetail() {
  const panel = $('#job-detail-panel');
  const overlay = $('#overlay');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
}

// ============================================================
// SKILL GAP ANALYSIS
// ============================================================
function runSkillGapAnalysis() {
  const profile = APP.candidateProfile || DEFAULT_PROFILE;
  const candidateSkills = (profile.skills || []).map(s => s.toLowerCase());

  // Aggregate missing skills from top 10 matches
  const topJobs = (APP.jobMatchResults.length > 0 ? APP.jobMatchResults : runJobMatches()).slice(0, 10);

  const missingCount = {};
  const categoryMap = {};

  topJobs.forEach(job => {
    const all = [...(job.skills_required || []), ...(job.skills_preferred || [])];
    all.forEach(skill => {
      const matched = candidateSkills.some(cs =>
        cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs)
      );
      if (!matched) {
        missingCount[skill] = (missingCount[skill] || 0) + 1;
        categoryMap[skill] = getSkillCategory(skill);
      }
    });
  });

  // Sort by frequency
  const gaps = Object.entries(missingCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([skill, freq]) => ({ skill, freq, category: categoryMap[skill], priority: freq >= 5 ? 'high' : freq >= 3 ? 'medium' : 'low' }));

  // Current skills categorized
  const mySkills = profile.skills.map(s => ({ name: s, level: getSkillLevel(s, candidateSkills) }));

  // Category breakdown for radar
  const categories = {
    'Programming': { have: 0, need: 0, label: 'Programming' },
    'Framework': { have: 0, need: 0, label: 'Framework/Library' },
    'Data': { have: 0, need: 0, label: 'Data & Analytics' },
    'DevOps': { have: 0, need: 0, label: 'DevOps & Cloud' },
    'Design': { have: 0, need: 0, label: 'Design & UX' },
    'Business': { have: 0, need: 0, label: 'Business & Soft Skills' },
  };

  profile.skills.forEach(s => {
    const cat = getSkillCategory(s);
    if (categories[cat]) categories[cat].have++;
  });
  gaps.forEach(g => {
    if (categories[g.category]) categories[g.category].need++;
  });

  APP.skillGapResult = { gaps, mySkills, categories, totalGaps: gaps.length };
  renderSkillGap();
}

function getSkillCategory(skill) {
  const s = skill.toLowerCase();
  if (/python|javascript|typescript|java|kotlin|swift|go|php|ruby|c\+\+|sql|bash/.test(s)) return 'Programming';
  if (/react|vue|angular|node|express|django|flask|spring|tensorflow|pytorch|scikit/.test(s)) return 'Framework';
  if (/data|machine learning|analytics|statistics|tableau|power bi|nlp|spark/.test(s)) return 'Data';
  if (/docker|kubernetes|aws|azure|gcp|cloud|devops|ci\/cd|linux|terraform/.test(s)) return 'DevOps';
  if (/figma|design|ux|ui|figma|adobe|wireframe|prototype/.test(s)) return 'Design';
  return 'Business';
}

function getSkillLevel(skill, allSkills) {
  // Simulate a level (in real app this would come from user input)
  const high = ['javascript', 'python', 'html', 'css', 'react', 'git', 'sql'];
  const med = ['node.js', 'typescript', 'rest api', 'data analysis', 'figma'];
  const s = skill.toLowerCase();
  if (high.some(h => s.includes(h))) return 85 + Math.floor(Math.random() * 10);
  if (med.some(m => s.includes(m))) return 60 + Math.floor(Math.random() * 20);
  return 40 + Math.floor(Math.random() * 25);
}

function renderSkillGap() {
  const result = APP.skillGapResult;
  if (!result) return;

  // Update stats
  $('#gap-count').textContent = result.totalGaps;
  $('#gap-high-count').textContent = result.gaps.filter(g => g.priority === 'high').length;
  $('#my-skill-count').textContent = (APP.candidateProfile || DEFAULT_PROFILE).skills.length;

  // Gap list
  const gapList = $('#gap-list');
  if (gapList) {
    gapList.innerHTML = result.gaps.map(g => `
      <div class="gap-card">
        <div class="gap-icon" style="${g.priority === 'high' ? 'background:var(--danger-bg)' : g.priority === 'medium' ? 'background:var(--warning-bg)' : ''}">
          ${g.priority === 'high' ? '🔴' : g.priority === 'medium' ? '🟡' : '🟢'}
        </div>
        <div style="flex:1;min-width:0">
          <div class="gap-title">${g.skill}</div>
          <div class="gap-desc">Dibutuhkan ${g.freq}/10 lowongan teratas · ${g.category}</div>
          <div class="gap-tags">
            <span class="badge ${g.priority === 'high' ? 'badge-red' : g.priority === 'medium' ? 'badge-yellow' : 'badge-green'}">${g.priority === 'high' ? 'Prioritas Tinggi' : g.priority === 'medium' ? 'Prioritas Sedang' : 'Rendah'}</span>
            <span class="badge badge-gray">${g.category}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Current skills
  const mySkillsEl = $('#my-skills-list');
  if (mySkillsEl) {
    mySkillsEl.innerHTML = result.mySkills.map(s => `
      <div class="skill-row">
        <div class="s-name">${s.name}</div>
        <div class="s-bar">
          <div class="progress-bar"><div class="progress-fill" style="width:${s.level}%"></div></div>
        </div>
        <div class="s-pct">${s.level}%</div>
      </div>
    `).join('');
  }

  // Category stats
  const catEl = $('#skill-categories');
  if (catEl) {
    catEl.innerHTML = Object.values(result.categories).map(c => `
      <div class="skill-bar-row">
        <div class="skill-bar-label">
          <span class="s-name">${c.label}</span>
          <span class="s-pct">${c.have} skill</span>
        </div>
        <div class="progress-bar" style="margin-bottom:4px">
          <div class="progress-fill" style="width:${Math.min(100, c.have * 15)}%"></div>
        </div>
        ${c.need > 0 ? `<div style="font-size:11.5px;color:var(--danger);font-weight:600">+${c.need} perlu ditambahkan</div>` : ''}
      </div>
    `).join('');
  }

  // Recommendations
  const recEl = $('#recommendations-list');
  if (recEl) {
    const recs = generateRecommendations(result.gaps);
    recEl.innerHTML = recs.map(r => `
      <div class="gap-card">
        <div class="gap-icon">${r.icon}</div>
        <div style="flex:1;min-width:0">
          <div class="gap-title">${r.title}</div>
          <div class="gap-desc">${r.desc}</div>
          <div class="gap-tags">
            ${r.tags.map(t => `<span class="badge badge-blue">${t}</span>`).join('')}
            ${r.duration ? `<span class="badge badge-gray">⏱ ${r.duration}</span>` : ''}
          </div>
        </div>
      </div>
    `).join('');
  }

  // Draw SVG radar
  drawRadarChart(result.categories);
}

function generateRecommendations(gaps) {
  const recs = [];
  const hasMLGap = gaps.some(g => g.category === 'Data' && g.priority !== 'low');
  const hasDevOpsGap = gaps.some(g => g.category === 'DevOps');
  const hasFEGap = gaps.some(g => ['React', 'Vue.js', 'TypeScript'].includes(g.skill));
  const hasBEGap = gaps.some(g => ['Node.js', 'Docker', 'Microservices'].includes(g.skill));

  recs.push({
    icon: '🎓',
    title: 'Ikuti Kursus Online Terkait',
    desc: 'Platform seperti Dicoding, Coursera, Udemy, dan Buildwithangga menawarkan kursus berkualitas untuk skill yang dibutuhkan industri Indonesia.',
    tags: gaps.slice(0, 3).map(g => g.skill),
    duration: '1-3 bulan',
  });

  if (hasMLGap) {
    recs.push({
      icon: '🤖',
      title: 'Kuasai Machine Learning & Data Science',
      desc: 'Skill ML/DS sangat diminati di Indonesia. Mulai dengan Python, pandas, scikit-learn, lalu lanjutkan ke TensorFlow atau PyTorch.',
      tags: ['Python', 'Scikit-learn', 'TensorFlow'],
      duration: '3-6 bulan',
    });
  }

  if (hasDevOpsGap) {
    recs.push({
      icon: '☁️',
      title: 'Pelajari Cloud & DevOps',
      desc: 'Sertifikasi AWS, Azure, atau GCP sangat meningkatkan nilai Anda di pasar kerja. Mulai dengan AWS Cloud Practitioner.',
      tags: ['Docker', 'Kubernetes', 'AWS'],
      duration: '2-4 bulan',
    });
  }

  if (hasFEGap) {
    recs.push({
      icon: '⚛️',
      title: 'Perdalam Frontend Framework',
      desc: 'React.js adalah framework paling banyak digunakan di Indonesia. Kuasai hooks, state management, dan TypeScript.',
      tags: ['React', 'TypeScript', 'Redux'],
      duration: '1-2 bulan',
    });
  }

  if (hasBEGap) {
    recs.push({
      icon: '🔧',
      title: 'Tingkatkan Skill Backend & Infrastructure',
      desc: 'Node.js, Docker, dan microservices adalah skill kritis untuk backend developer modern. Pelajari containerisasi dan orchestration.',
      tags: ['Node.js', 'Docker', 'Microservices'],
      duration: '2-3 bulan',
    });
  }

  recs.push({
    icon: '💼',
    title: 'Bangun Portfolio & Proyek Nyata',
    desc: 'Buat 2-3 proyek nyata yang mendemonstrasikan skill Anda. Upload ke GitHub dan buat demo yang dapat diakses online.',
    tags: ['GitHub', 'Portfolio', 'Open Source'],
    duration: '1-2 bulan',
  });

  recs.push({
    icon: '🤝',
    title: 'Aktif di Komunitas Tech Indonesia',
    desc: 'Bergabunglah dengan komunitas seperti GDSC, Hacktoberfest, atau forum lokal. Networking sangat penting untuk mendapatkan pekerjaan.',
    tags: ['Networking', 'Komunitas', 'Mentoring'],
    duration: 'Ongoing',
  });

  return recs.slice(0, 5);
}

function drawRadarChart(categories) {
  const svgEl = $('#radar-svg');
  if (!svgEl) return;

  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const r = 80;
  const labels = Object.values(categories).map(c => c.label.split(' ')[0]);
  const values = Object.values(categories).map(c => Math.min(1, c.have / 7));
  const n = labels.length;
  const step = (Math.PI * 2) / n;

  const pt = (val, i) => {
    const angle = i * step - Math.PI / 2;
    const x = cx + val * r * Math.cos(angle);
    const y = cy + val * r * Math.sin(angle);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const gridLines = [0.25, 0.5, 0.75, 1].map(lvl => {
    const pts = Array.from({ length: n }, (_, i) => pt(lvl, i)).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#e5e7eb" stroke-width="1"/>`;
  }).join('');

  const axes = Array.from({ length: n }, (_, i) => {
    const end = pt(1, i);
    return `<line x1="${cx}" y1="${cy}" x2="${end.split(',')[0]}" y2="${end.split(',')[1]}" stroke="#e5e7eb" stroke-width="1"/>`;
  }).join('');

  const dataPoints = values.map((v, i) => pt(v, i)).join(' ');

  const labelEls = labels.map((l, i) => {
    const angle = i * step - Math.PI / 2;
    const lx = cx + (r + 20) * Math.cos(angle);
    const ly = cy + (r + 20) * Math.sin(angle);
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="9" fill="#6b7280" font-family="system-ui">${l}</text>`;
  }).join('');

  svgEl.innerHTML = `
    ${gridLines}
    ${axes}
    <polygon points="${dataPoints}" fill="rgba(37,99,235,.15)" stroke="#2563eb" stroke-width="2"/>
    ${labelEls}
  `;
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const profile = APP.candidateProfile || DEFAULT_PROFILE;
  const skills = profile.skills || DEFAULT_PROFILE.skills;

  // Run matches if not done
  if (APP.jobMatchResults.length === 0 && APP.jobs.length > 0) {
    runJobMatches();
  }

  const topMatch = APP.jobMatchResults[0];
  const avgScore = APP.jobMatchResults.length > 0
    ? Math.round(APP.jobMatchResults.slice(0, 5).reduce((a, b) => a + b.score, 0) / 5)
    : 0;

  // Update stats
  const setEl = (id, val) => { const el = $(`#${id}`); if (el) el.textContent = val; };
  setEl('dash-skill-count', skills.length);
  setEl('dash-match-count', APP.jobMatchResults.filter(j => j.score >= 60).length);
  setEl('dash-avg-score', avgScore ? avgScore + '%' : '—');
  setEl('dash-top-match', topMatch ? topMatch.score + '%' : '—');

  // Name greeting
  const greeting = $('#dash-greeting');
  if (greeting) greeting.textContent = `Selamat datang, ${profile.name.split(' ')[0]}! 👋`;

  // Top skills bar
  const topSkillsEl = $('#top-skills-bars');
  if (topSkillsEl) {
    const skillsToShow = skills.slice(0, 6).map((s, i) => ({
      name: s, pct: 90 - i * 8
    }));
    topSkillsEl.innerHTML = skillsToShow.map(s => `
      <div class="skill-bar-row">
        <div class="skill-bar-label">
          <span class="s-name">${s.name}</span>
          <span class="s-pct">${s.pct}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${s.pct}%"></div>
        </div>
      </div>
    `).join('');
  }

  // Top 3 recommendations
  const topJobsEl = $('#dash-top-jobs');
  if (topJobsEl && APP.jobMatchResults.length > 0) {
    topJobsEl.innerHTML = APP.jobMatchResults.slice(0, 3).map((job, i) => `
      <div class="activity-item" style="cursor:pointer" onclick="navigate('jobs')">
        <div class="activity-dot" style="background:var(--blue-pale)">${i + 1}</div>
        <div class="activity-info" style="flex:1">
          <div class="title">${job.title}</div>
          <div class="meta">${job.company} · ${job.location}</div>
        </div>
        <div style="font-size:14px;font-weight:800;color:var(--blue)">${job.score}%</div>
      </div>
    `).join('');
  }

  // Profile completeness
  const sections = [
    { label: 'Informasi Dasar', done: !!(profile.name && profile.email) },
    { label: 'Pendidikan', done: !!(profile.university || profile.major) },
    { label: 'Skill & Keahlian', done: skills.length >= 5 },
    { label: 'Pengalaman Kerja', done: !!(profile.experience?.length) },
    { label: 'Analisis CV', done: !!APP.cvAnalysisResult },
  ];
  const completeness = Math.round(sections.filter(s => s.done).length / sections.length * 100);

  const progEl = $('#profile-completeness');
  if (progEl) {
    progEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div class="card-title">📊 Kelengkapan Profil</div>
        <span class="badge badge-blue">${completeness}%</span>
      </div>
      <div class="progress-bar" style="height:9px;margin-bottom:16px"><div class="progress-fill" style="width:${completeness}%"></div></div>
      ${sections.map(s => `
        <div class="completeness-row">
          <span class="c-status">${s.done ? '✅' : '⬜'}</span>
          <span class="c-label">${s.label}</span>
          <span class="c-pct ${s.done ? 'done' : 'todo'}">${s.done ? '100%' : '0%'}</span>
        </div>
      `).join('')}
    `;
  }

  // Insights
  const insightsEl = $('#insights-list');
  if (insightsEl) {
    const insights = [];
    if (topMatch) insights.push({ icon: '🏆', label: `Top Match: ${topMatch.title}`, desc: `${topMatch.company} — Kecocokan ${topMatch.score}%` });
    if (skills.length < 8) insights.push({ icon: '📚', label: 'Tambah skill Anda', desc: `Profil dengan 8+ skill mendapat 2× lebih banyak match` });
    else insights.push({ icon: '⭐', label: 'Profil skill lengkap!', desc: `Anda memiliki ${skills.length} skill yang terdaftar` });
    if (!APP.cvAnalysisResult) insights.push({ icon: '📄', label: 'Analisis CV belum dilakukan', desc: 'Gunakan CV Analyzer untuk meningkatkan profil Anda' });
    insights.push({ icon: '💡', label: 'Tingkatkan kecocokan', desc: 'Tambahkan skill yang sering diminta: TypeScript, Docker, Cloud' });

    insightsEl.innerHTML = insights.map(i => `
      <div class="insight-item" role="listitem">
        <div class="insight-icon-wrap">${i.icon}</div>
        <div class="insight-text">
          <div class="label">${i.label}</div>
          <div class="desc">${i.desc}</div>
        </div>
      </div>
    `).join('');
  }
}

// ============================================================
// CAREER PROFILE PAGE
// ============================================================
function renderProfile() {
  const profile = APP.candidateProfile || DEFAULT_PROFILE;
  const skills = profile.skills || DEFAULT_PROFILE.skills;

  // Header
  const headerEl = $('#profile-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="profile-avatar-lg">${profile.name[0]}</div>
      <div class="profile-info">
        <div class="profile-name">${profile.name}</div>
        <div class="profile-title">${profile.major || 'Fresh Graduate'} · ${profile.university || ''}</div>
        <div class="profile-meta-row">
          <div class="profile-meta-item">📧 ${profile.email}</div>
          <div class="profile-meta-item">📍 ${profile.location}</div>
          ${profile.phone ? `<div class="profile-meta-item">📱 ${profile.phone}</div>` : ''}
          ${profile.gpa ? `<div class="profile-meta-item">🎓 IPK ${profile.gpa}</div>` : ''}
        </div>
        <div class="profile-status-row">
          <span class="status-pill">🎓 Fresh Graduate</span>
          <span class="status-pill">✅ Open to Work</span>
        </div>
      </div>
    `;
  }

  // Summary
  const sumEl = $('#profile-summary');
  if (sumEl) sumEl.textContent = profile.summary || DEFAULT_PROFILE.summary;

  // Skills
  const skillsEl = $('#profile-skills');
  if (skillsEl) {
    skillsEl.innerHTML = skills.map(s => `<span class="skill-tag">${s}</span>`).join('');
  }

  // Education timeline
  const eduEl = $('#profile-education');
  if (eduEl) {
    const edu = profile.education || DEFAULT_PROFILE.education;
    eduEl.innerHTML = edu.map(e => `
      <div class="timeline-item">
        <div class="timeline-dot">🎓</div>
        <div>
          <div class="timeline-title">${e.degree}</div>
          <div class="timeline-org">${e.institution}</div>
          <div class="timeline-period">${e.period} ${e.gpa ? `· IPK ${e.gpa}` : ''}</div>
        </div>
      </div>
    `).join('');
  }

  // Experience
  const expEl = $('#profile-experience');
  if (expEl) {
    const exp = profile.experience || DEFAULT_PROFILE.experience;
    expEl.innerHTML = exp.map(e => `
      <div class="timeline-item">
        <div class="timeline-dot">💼</div>
        <div>
          <div class="timeline-title">${e.title}</div>
          <div class="timeline-org">${e.company}</div>
          <div class="timeline-period">${e.period}</div>
          ${e.desc ? `<div class="timeline-desc">${e.desc}</div>` : ''}
        </div>
      </div>
    `).join('');
  }

  // Analysis results
  const matchEl = $('#profile-match-results');
  if (matchEl && APP.jobMatchResults.length > 0) {
    matchEl.innerHTML = APP.jobMatchResults.slice(0, 5).map((job, i) => `
      <div class="activity-item" style="cursor:pointer" onclick="navigate('jobs')">
        <div class="rank-badge ${i < 3 ? `rank-${i+1}` : 'rank-other'}" style="flex-shrink:0">#${i+1}</div>
        <div class="activity-info" style="flex:1">
          <div class="title">${job.title}</div>
          <div class="meta">${job.company} · ${job.score}% cocok</div>
        </div>
        <div class="progress-bar" style="width:60px"><div class="progress-fill" style="width:${job.score}%"></div></div>
      </div>
    `).join('');
  } else if (matchEl) {
    matchEl.innerHTML = `<div class="empty-state" style="padding:20px"><div class="icon" style="font-size:32px">🔍</div><p>Belum ada hasil matching. Kunjungi Job Matching.</p></div>`;
  }

  // Certifications
  const certEl = $('#profile-certs');
  if (certEl) {
    const certs = profile.certifications || DEFAULT_PROFILE.certifications;
    certEl.innerHTML = certs.map(c => `<span class="skill-tag" style="background:#f0f9ff;color:var(--navy);border-color:#bae6fd">🏅 ${c}</span>`).join('');
  }

  // Languages
  const langEl = $('#profile-languages');
  if (langEl) {
    const langs = profile.languages || DEFAULT_PROFILE.languages;
    langEl.innerHTML = langs.map(l => `<span class="skill-tag">🌐 ${l}</span>`).join('');
  }
}

// ============================================================
// UPDATE HELPERS
// ============================================================
function updateNavBadges() {
  const badge = $('#nav-job-badge');
  if (badge && APP.jobMatchResults.length > 0) {
    const high = APP.jobMatchResults.filter(j => j.score >= 70).length;
    badge.textContent = high + ' match';
  }
}

function updateDashboardAfterAnalysis() {
  if (APP.currentPage === 'dashboard') renderDashboard();
}

// ============================================================
// SAMPLE CV CONTENT (for demo/fill button)
// ============================================================
const SAMPLE_CV_TEXT = `Nama: Andi Pratama
Email: andi.pratama@gmail.com
Telepon: +62 812-3456-7890
Lokasi: Jakarta Selatan

RINGKASAN PROFIL
Mahasiswa tingkat akhir Teknik Informatika Universitas Indonesia dengan IPK 3.72. 
Berpengalaman dalam pengembangan web menggunakan React.js dan Python. 
Memiliki passion kuat di bidang teknologi dan problem solving.

PENDIDIKAN
S1 Teknik Informatika - Universitas Indonesia (2020-2024)
IPK: 3.72/4.00

PENGALAMAN KERJA
Frontend Developer Intern - Startup TechID (Jun 2023 - Des 2023)
- Membangun UI komponen menggunakan React.js dan TypeScript
- Berkolaborasi dengan tim backend untuk integrasi REST API
- Meningkatkan performa halaman sebesar 30% menggunakan code splitting

Web Developer Freelance (Jan 2023 - Mei 2023)
- Mengembangkan 5 website untuk klien UMKM
- Menggunakan HTML, CSS, JavaScript, dan PHP

SKILL TEKNIS
JavaScript, Python, HTML, CSS, React, Node.js, SQL, Git, REST API, 
TypeScript, MongoDB, Data Analysis, Figma, Agile

SERTIFIKASI
- Google IT Support Certificate
- Meta Front-End Developer Certificate
- Dicoding Belajar Dasar Pemrograman Web

BAHASA
- Bahasa Indonesia (Native)
- English (Professional - TOEFL 580)`;

// ============================================================
// INIT
// ============================================================
async function init() {
  // Load jobs data
  await loadJobs();

  // Set default profile
  APP.candidateProfile = { ...DEFAULT_PROFILE };

  // Run initial job matching
  if (APP.jobs.length > 0) {
    runJobMatches();
  }

  // Render dashboard
  renderDashboard();
  updateNavBadges();

  // Bind navigation
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const page = item.dataset.page;
      if (page) navigate(page);
    });
  });

  // Hamburger
  const hamburger = $('#hamburger');
  const sidebar = $('.sidebar');
  const overlay = $('#overlay');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });
  }

  if (overlay) {
    overlay.addEventListener('click', () => {
      closeJobDetail();
      sidebar.classList.remove('open');
      if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
    });
  }

  // CV Form
  const analyzeBtn = $('#analyze-btn');
  if (analyzeBtn) analyzeBtn.addEventListener('click', runCVAnalysis);

  const fillSampleBtn = $('#fill-sample-btn');
  if (fillSampleBtn) {
    fillSampleBtn.addEventListener('click', () => {
      $('#cv-name-input').value = 'Andi Pratama';
      $('#cv-email-input').value = 'andi.pratama@gmail.com';
      $('#cv-uni-input').value = 'Universitas Indonesia';
      $('#cv-major-input').value = 'Teknik Informatika';
      $('#cv-skills-input').value = 'JavaScript, Python, HTML, CSS, React, Node.js, SQL, Git, REST API, TypeScript, Data Analysis, Figma';
      $('#cv-exp-input').value = 'Frontend Developer Intern di Startup TechID (2023)\nWeb Developer Freelance (2023)';
      $('#cv-text-input').value = SAMPLE_CV_TEXT;
      showToast('Data sampel berhasil diisi!', 'success');
    });
  }

  // Job filters
  const searchInput = $('#job-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      APP.currentFilter.search = e.target.value;
      applyJobFilters();
    });
  }

  const catSelect = $('#job-category');
  if (catSelect) {
    catSelect.addEventListener('change', (e) => {
      APP.currentFilter.category = e.target.value;
      applyJobFilters();
    });
  }

  const levelSelect = $('#job-level');
  if (levelSelect) {
    levelSelect.addEventListener('change', (e) => {
      APP.currentFilter.level = e.target.value;
      applyJobFilters();
    });
  }

  // Upload area drag/drop (visual only)
  const uploadArea = $('#cv-upload-area');
  if (uploadArea) {
    uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('drag-over'); });
    uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('drag-over'));
    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('drag-over');
      showToast('File terdeteksi! Silakan salin isi CV ke form di bawah untuk analisis.', 'info', 4000);
    });
    uploadArea.addEventListener('click', () => {
      showToast('Untuk demo ini, silakan isi form CV secara manual atau gunakan data sampel.', 'info', 4000);
    });
  }

  // Profile edit button
  const editProfileBtn = $('#edit-profile-btn');
  if (editProfileBtn) {
    editProfileBtn.addEventListener('click', () => {
      navigate('cv');
      showToast('Gunakan form CV Analyzer untuk memperbarui profil Anda.', 'info');
    });
  }

  console.log('CareerMatch AI initialized successfully ✅');
}

// Minimal fallback jobs (in case fetch fails)
const FALLBACK_JOBS = [
  { id: 'F001', title: 'Frontend Developer', company: 'Tokopedia', location: 'Jakarta', type: 'Full-time', level: 'Junior', salary: 'Rp 6-10jt', category: 'Technology', skills_required: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'], skills_preferred: ['TypeScript', 'Redux'], description: 'Develop responsive UI.', requirements: ['S1 Informatika'], benefits: ['BPJS'], logo: 'T' },
  { id: 'F002', title: 'Data Analyst', company: 'BCA', location: 'Jakarta', type: 'Full-time', level: 'Entry Level', salary: 'Rp 5-8jt', category: 'Data & Analytics', skills_required: ['SQL', 'Excel', 'Data Analysis', 'Statistics'], skills_preferred: ['Python', 'Tableau'], description: 'Analyze banking data.', requirements: ['S1 Statistika'], benefits: ['BPJS'], logo: 'B' },
];

document.addEventListener('DOMContentLoaded', init);
