/* ============================
   RESUMEFORGE — APPLICATION LOGIC
   ============================ */

// ============================
// STATE
// ============================
let currentStep = 0;
const totalSteps = 6;
let zoomLevel = 100;
let selectedTemplate = 'modern';
let accentColor = '#6366f1';
let pinMode = null; // 'set' | 'verify' | 'remove'

// ============================
// DOM REFERENCES
// ============================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ============================
// INITIALIZATION
// ============================
document.addEventListener('DOMContentLoaded', () => {
    initPINCheck();
    initStepNavigation();
    initFormListeners();
    initTemplateSelector();
    initColorPicker();
    initPhotoUpload();
    initDynamicSections();
    initZoom();
    initATSChecker();
    initPINModal();
    initSectionVisibility();
    initQRToggle();
    initDownloadButtons();
    initSampleData();
    initThemeToggle();
    initStrengthMeter();
    initKeyboardShortcuts();
    initAITips();
    initDragAndDrop();
    initShortcutsPanel();
    loadDraft();
    updatePreview();
    updateStrengthMeter();
    updateAnalytics();
});

// ============================
// PIN LOCK SYSTEM
// ============================
function initPINCheck() {
    const savedPin = localStorage.getItem('rf_pin');
    if (savedPin) {
        showPINModal('verify');
    }
}

function initPINModal() {
    $('#btn-pin').addEventListener('click', () => {
        const savedPin = localStorage.getItem('rf_pin');
        showPINModal(savedPin ? 'remove' : 'set');
    });

    $('#pin-cancel').addEventListener('click', closePINModal);

    // Auto-focus next pin box
    $$('.pin-box').forEach((box, i) => {
        box.addEventListener('input', (e) => {
            if (e.target.value && i < 3) {
                $$('.pin-box')[i + 1].focus();
            }
        });
        box.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && i > 0) {
                $$('.pin-box')[i - 1].focus();
            }
        });
    });

    $('#pin-submit').addEventListener('click', handlePINSubmit);
}

function showPINModal(mode) {
    pinMode = mode;
    const modal = $('#pin-modal');
    const title = $('#pin-modal-title');
    const desc = $('#pin-modal-desc');
    const cancelBtn = $('#pin-cancel');

    $$('.pin-box').forEach(b => { b.value = ''; });
    $('#pin-error').classList.add('hidden');

    if (mode === 'set') {
        title.textContent = '🔐 Set PIN to Protect Your Draft';
        desc.textContent = 'Choose a 4-digit PIN to lock your saved data';
        cancelBtn.classList.remove('hidden');
    } else if (mode === 'verify') {
        title.textContent = '🔒 Enter PIN to Unlock';
        desc.textContent = 'Your saved draft is protected. Enter PIN to access.';
        cancelBtn.classList.add('hidden');
    } else if (mode === 'remove') {
        title.textContent = '🔓 Remove PIN Protection';
        desc.textContent = 'Enter your current PIN to remove protection';
        cancelBtn.classList.remove('hidden');
    }

    modal.classList.remove('hidden');
    setTimeout(() => $$('.pin-box')[0].focus(), 100);
}

function closePINModal() {
    $('#pin-modal').classList.add('hidden');
    pinMode = null;
}

function handlePINSubmit() {
    const pin = Array.from($$('.pin-box')).map(b => b.value).join('');
    if (pin.length !== 4) {
        $('#pin-error').textContent = 'Please enter all 4 digits.';
        $('#pin-error').classList.remove('hidden');
        return;
    }

    const savedPin = localStorage.getItem('rf_pin');

    if (pinMode === 'set') {
        localStorage.setItem('rf_pin', hashPIN(pin));
        closePINModal();
        showToast('PIN set successfully! 🔐');
    } else if (pinMode === 'verify') {
        if (hashPIN(pin) === savedPin) {
            closePINModal();
            showToast('Unlocked! 🔓');
        } else {
            $('#pin-error').textContent = 'Incorrect PIN. Try again.';
            $('#pin-error').classList.remove('hidden');
            $$('.pin-box').forEach(b => { b.value = ''; });
            $$('.pin-box')[0].focus();
        }
    } else if (pinMode === 'remove') {
        if (hashPIN(pin) === savedPin) {
            localStorage.removeItem('rf_pin');
            closePINModal();
            showToast('PIN removed! 🔓');
        } else {
            $('#pin-error').textContent = 'Incorrect PIN. Try again.';
            $('#pin-error').classList.remove('hidden');
            $$('.pin-box').forEach(b => { b.value = ''; });
            $$('.pin-box')[0].focus();
        }
    }
}

function hashPIN(pin) {
    // Simple hash for client-side PIN (not cryptographic security)
    let hash = 0;
    const str = 'RF_' + pin + '_SALT';
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(36);
}

// ============================
// STEP NAVIGATION (with animations)
// ============================
function initStepNavigation() {
    $('#btn-next').addEventListener('click', () => {
        if (currentStep < totalSteps - 1) {
            if (validateStep(currentStep)) {
                animateStep('next');
            }
        }
    });

    $('#btn-prev').addEventListener('click', () => {
        if (currentStep > 0) {
            animateStep('prev');
        }
    });

    // Click on step dots
    $$('.step-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            const targetStep = parseInt(dot.dataset.step);
            if (targetStep < currentStep) {
                // Going back
                while (currentStep > targetStep) {
                    animateStep('prev');
                }
            } else if (targetStep > currentStep) {
                // Going forward — validate each step
                if (validateStep(currentStep)) {
                    animateStep('next');
                }
            }
        });
    });
}

function animateStep(direction) {
    const currentEl = $(`.form-step[data-step="${currentStep}"]`);
    const outClass = direction === 'next' ? 'slide-out-left' : 'slide-out-right';
    const inClass = direction === 'next' ? 'slide-in-right' : 'slide-in-left';

    currentEl.classList.add(outClass);

    setTimeout(() => {
        currentEl.classList.remove('active', outClass);

        if (direction === 'next') {
            currentStep++;
        } else {
            currentStep--;
        }

        const nextEl = $(`.form-step[data-step="${currentStep}"]`);
        nextEl.classList.add('active', inClass);

        setTimeout(() => nextEl.classList.remove(inClass), 350);

        updateStepUI();
    }, 280);
}

function updateStepUI() {
    // Update dots
    $$('.step-dot').forEach((dot, i) => {
        dot.classList.remove('active', 'completed');
        if (i === currentStep) dot.classList.add('active');
        else if (i < currentStep) dot.classList.add('completed');
    });

    // Update nav buttons
    $('#btn-prev').disabled = currentStep === 0;
    if (currentStep === totalSteps - 1) {
        $('#btn-next').classList.add('hidden');
    } else {
        $('#btn-next').classList.remove('hidden');
    }
}

// ============================
// FORM VALIDATION
// ============================
function validateStep(step) {
    clearErrors();
    let valid = true;

    if (step === 0) {
        const name = $('#fullName').value.trim();
        const email = $('#email').value.trim();
        const phone = $('#phone').value.trim();

        if (!name) { showError('#fullName', 'Full name is required'); valid = false; }
        if (!email) { showError('#email', 'Email is required'); valid = false; }
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError('#email', 'Invalid email format'); valid = false; }
        if (!phone) { showError('#phone', 'Phone number is required'); valid = false; }
    }

    return valid;
}

function showError(selector, msg) {
    const input = $(selector);
    input.classList.add('error');
    const errorEl = input.parentElement.querySelector('.error-msg');
    if (errorEl) {
        errorEl.textContent = msg;
        errorEl.classList.remove('hidden');
    }
}

function clearErrors() {
    $$('.error').forEach(el => el.classList.remove('error'));
    $$('.error-msg').forEach(el => { el.textContent = ''; el.classList.add('hidden'); });
}

// ============================
// FORM INPUT LISTENERS (Live Preview)
// ============================
let saveTimeout;

function initFormListeners() {
    const formFields = [
        '#fullName', '#jobTitle', '#email', '#phone', '#location',
        '#linkedin', '#github', '#portfolio', '#summary'
    ];

    formFields.forEach(sel => {
        const el = $(sel);
        if (el) {
            el.addEventListener('input', () => {
                updatePreview();
                debounceSave();
            });
        }
    });

    // Character counter for summary
    $('#summary').addEventListener('input', () => {
        const count = $('#summary').value.length;
        $('#summary-count').textContent = `${count}/300`;
    });

    // Dynamic section inputs — delegate
    document.addEventListener('input', (e) => {
        if (e.target.matches('.edu-degree, .edu-institution, .edu-year, .edu-grade, ' +
            '.skill-name, .skill-level, .exp-role, .exp-company, .exp-duration, .exp-desc, ' +
            '.proj-name, .proj-tech, .proj-desc, .proj-link, .cert-name, .cert-issuer, .cert-year')) {
            updatePreview();
            debounceSave();
        }
    });

    document.addEventListener('change', (e) => {
        if (e.target.matches('.skill-level')) {
            updatePreview();
            debounceSave();
        }
    });
}

function debounceSave() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
        saveDraft();
        showAutoSaveIndicator();
        updateStrengthMeter();
        updateAnalytics();
    }, 500);
}

// ============================
// TEMPLATE SELECTOR
// ============================
function initTemplateSelector() {
    $$('.tmpl-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            $$('.tmpl-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedTemplate = btn.dataset.template;
            $('#resume-preview').className = `template-${selectedTemplate}`;
            debounceSave();
        });
    });
}

// ============================
// COLOR PICKER
// ============================
function initColorPicker() {
    $$('.color-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
            $$('.color-swatch').forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            accentColor = swatch.dataset.color;
            applyAccentColor();
            debounceSave();
        });
    });

    $('#custom-color').addEventListener('input', (e) => {
        accentColor = e.target.value;
        $$('.color-swatch').forEach(s => s.classList.remove('active'));
        applyAccentColor();
        debounceSave();
    });
}

function applyAccentColor() {
    document.documentElement.style.setProperty('--resume-accent', accentColor);
}

// ============================
// PHOTO UPLOAD
// ============================
function initPhotoUpload() {
    $('#photo-input').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const maxSize = 2 * 1024 * 1024; // 2MB limit
        if (file.size > maxSize) {
            showToast('Photo must be under 2MB', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target.result;
            $('#photo-img').src = dataUrl;
            $('#photo-img').classList.remove('hidden');
            $('.photo-placeholder').classList.add('hidden');
            $('#photo-remove').classList.remove('hidden');

            // Update resume preview
            $('#resume-photo').src = dataUrl;
            $('#resume-photo').classList.remove('hidden');
            $('.resume-photo-wrap').classList.add('visible');
            debounceSave();
        };
        reader.readAsDataURL(file);
    });

    $('#photo-remove').addEventListener('click', () => {
        $('#photo-img').src = '';
        $('#photo-img').classList.add('hidden');
        $('.photo-placeholder').classList.remove('hidden');
        $('#photo-remove').classList.add('hidden');
        $('#photo-input').value = '';

        $('#resume-photo').src = '';
        $('#resume-photo').classList.add('hidden');
        $('.resume-photo-wrap').classList.remove('visible');
        debounceSave();
    });
}

// ============================
// DYNAMIC SECTIONS (Add/Remove)
// ============================
function initDynamicSections() {
    $('#add-education').addEventListener('click', () => addEntry('education'));
    $('#add-skill').addEventListener('click', () => addEntry('skills'));
    $('#add-experience').addEventListener('click', () => addEntry('experience'));
    $('#add-project').addEventListener('click', () => addEntry('projects'));
    $('#add-certification').addEventListener('click', () => addEntry('certifications'));

    // Remove buttons (delegate)
    document.addEventListener('click', (e) => {
        if (e.target.matches('.btn-remove, .btn-remove-inline')) {
            const card = e.target.closest('.entry-card, .skill-entry');
            const section = e.target.dataset.section || e.target.closest('[data-section]')?.dataset?.section;
            if (card) {
                card.style.animation = 'slideOutLeft 0.25s ease forwards';
                setTimeout(() => {
                    card.remove();
                    renumberEntries(section);
                    updatePreview();
                    debounceSave();
                }, 250);
            }
        }
    });
}

function addEntry(section) {
    const container = $(`#${section}-entries`);
    const count = container.querySelectorAll('.entry-card').length;

    let html = '';

    if (section === 'education') {
        html = `
            <div class="entry-card" data-index="${count}">
                <div class="entry-header">
                    <span class="entry-num">${count + 1}</span>
                    <button class="btn-remove" data-section="education" data-index="${count}">&times;</button>
                </div>
                <div class="form-grid">
                    <div class="form-group"><label>Degree</label><input type="text" class="edu-degree" placeholder="B.E in AIML"></div>
                    <div class="form-group"><label>Institution</label><input type="text" class="edu-institution" placeholder="XYZ College"></div>
                    <div class="form-group"><label>Year</label><input type="text" class="edu-year" placeholder="2024 - 2028"></div>
                    <div class="form-group"><label>Grade</label><input type="text" class="edu-grade" placeholder="8.5 CGPA"></div>
                </div>
            </div>`;
    } else if (section === 'skills') {
        html = `
            <div class="entry-card skill-entry" data-index="${count}">
                <div class="skill-row">
                    <input type="text" class="skill-name" placeholder="e.g. Python">
                    <select class="skill-level">
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate" selected>Intermediate</option>
                        <option value="Advanced">Advanced</option>
                        <option value="Expert">Expert</option>
                    </select>
                    <button class="btn-remove-inline" data-section="skills" data-index="${count}">&times;</button>
                </div>
            </div>`;
    } else if (section === 'experience') {
        html = `
            <div class="entry-card" data-index="${count}">
                <div class="entry-header">
                    <span class="entry-num">${count + 1}</span>
                    <button class="btn-remove" data-section="experience" data-index="${count}">&times;</button>
                </div>
                <div class="form-grid">
                    <div class="form-group"><label>Job Title</label><input type="text" class="exp-role" placeholder="Frontend Intern"></div>
                    <div class="form-group"><label>Company</label><input type="text" class="exp-company" placeholder="Tech Corp"></div>
                    <div class="form-group"><label>Duration</label><input type="text" class="exp-duration" placeholder="Jun 2025 - Aug 2025"></div>
                </div>
                <div class="form-group full-width"><label>Description</label><textarea class="exp-desc" rows="2" placeholder="Responsibilities..."></textarea></div>
            </div>`;
    } else if (section === 'projects') {
        html = `
            <div class="entry-card" data-index="${count}">
                <div class="entry-header">
                    <span class="entry-num">${count + 1}</span>
                    <button class="btn-remove" data-section="projects" data-index="${count}">&times;</button>
                </div>
                <div class="form-grid">
                    <div class="form-group"><label>Project Name</label><input type="text" class="proj-name" placeholder="Project Name"></div>
                    <div class="form-group"><label>Technologies</label><input type="text" class="proj-tech" placeholder="HTML, CSS, JS"></div>
                    <div class="form-group"><label>Link</label><input type="url" class="proj-link" placeholder="github.com/..."></div>
                </div>
                <div class="form-group full-width"><label>Description</label><textarea class="proj-desc" rows="2" placeholder="Description..."></textarea></div>
            </div>`;
    } else if (section === 'certifications') {
        html = `
            <div class="entry-card" data-index="${count}">
                <div class="cert-row">
                    <input type="text" class="cert-name" placeholder="Certification Name">
                    <input type="text" class="cert-issuer" placeholder="Issuer">
                    <input type="text" class="cert-year" placeholder="Year">
                    <button class="btn-remove-inline" data-section="certifications" data-index="${count}">&times;</button>
                </div>
            </div>`;
    }

    const temp = document.createElement('div');
    temp.innerHTML = html;
    const newCard = temp.firstElementChild;
    newCard.style.animation = 'slideInRight 0.3s ease';
    container.appendChild(newCard);

    // Show first entry's remove button if now more than 1
    if (count >= 1) {
        const firstRemove = container.querySelector('.entry-card:first-child .btn-remove, .entry-card:first-child .btn-remove-inline');
        if (firstRemove) firstRemove.classList.remove('hidden');
    }
}

function renumberEntries(section) {
    const container = $(`#${section}-entries`);
    if (!container) return;
    container.querySelectorAll('.entry-num').forEach((num, i) => {
        num.textContent = i + 1;
    });
    // Hide remove button if only 1 entry left
    const entries = container.querySelectorAll('.entry-card');
    if (entries.length <= 1) {
        const btn = entries[0]?.querySelector('.btn-remove, .btn-remove-inline');
        if (btn) btn.classList.add('hidden');
    }
}

// ============================
// LIVE PREVIEW UPDATE
// ============================
function updatePreview() {
    // Personal
    const name = $('#fullName')?.value || 'Your Name';
    const title = $('#jobTitle')?.value || 'Your Title';
    const email = $('#email')?.value || 'email@example.com';
    const phone = $('#phone')?.value || '+91 9876543210';
    const location = $('#location')?.value || 'Location';
    const linkedin = $('#linkedin')?.value || '';
    const github = $('#github')?.value || '';
    const portfolio = $('#portfolio')?.value || '';
    const summary = $('#summary')?.value || 'A brief professional summary about yourself...';

    $('#r-name').textContent = name;
    $('#r-title').textContent = title;
    $('#r-email').innerHTML = `<i>✉</i> ${email}`;
    $('#r-phone').innerHTML = `<i>📱</i> ${phone}`;
    $('#r-location').innerHTML = `<i>📍</i> ${location}`;

    // Links
    toggleLink('#r-linkedin', linkedin, '🔗', 'LinkedIn');
    toggleLink('#r-github', github, '💻', 'GitHub');
    toggleLink('#r-portfolio', portfolio, '🌐', 'Portfolio');

    // Summary
    $('#r-summary').textContent = summary;

    // Education
    updateEducationPreview();

    // Skills
    updateSkillsPreview();

    // Experience
    updateExperiencePreview();

    // Projects
    updateProjectsPreview();

    // Certifications
    updateCertificationsPreview();
}

function toggleLink(selector, value, icon, label) {
    const el = $(selector);
    if (value.trim()) {
        el.innerHTML = `<i>${icon}</i> ${value}`;
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}

function updateEducationPreview() {
    const container = $('#r-education-list');
    const entries = $$('#education-entries .entry-card');
    let html = '';

    entries.forEach(entry => {
        const degree = entry.querySelector('.edu-degree')?.value || '';
        const institution = entry.querySelector('.edu-institution')?.value || '';
        const year = entry.querySelector('.edu-year')?.value || '';
        const grade = entry.querySelector('.edu-grade')?.value || '';

        if (degree || institution) {
            html += `
                <div class="r-edu-item">
                    <div class="r-edu-degree">${degree}</div>
                    <div class="r-edu-institution">${institution}</div>
                    <div class="r-edu-meta">
                        ${year ? `<span>${year}</span>` : ''}
                        ${grade ? `<span>${grade}</span>` : ''}
                    </div>
                </div>`;
        }
    });

    container.innerHTML = html || '<p style="color:#94a3b8;font-size:0.8rem;">No education entries yet.</p>';
}

function updateSkillsPreview() {
    const container = $('#r-skills-list');
    const entries = $$('#skills-entries .entry-card');
    const useTagCloud = $('#skill-tagcloud')?.checked;

    let html = '';

    if (useTagCloud) {
        container.className = 'r-skills-tags';
        const colors = ['#6366f1', '#10b981', '#f97316', '#e94560', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6', '#f59e0b', '#3b82f6'];
        let colorIndex = 0;
        entries.forEach(entry => {
            const name = entry.querySelector('.skill-name')?.value || '';
            if (name.trim()) {
                const c = colors[colorIndex % colors.length];
                html += `<span class="r-skill-tag" style="background:${c}15;color:${c};border-color:${c}30">${name}</span>`;
                colorIndex++;
            }
        });
    } else {
        container.className = 'r-skills-bars';
        entries.forEach(entry => {
            const name = entry.querySelector('.skill-name')?.value || '';
            const level = entry.querySelector('.skill-level')?.value || 'Intermediate';
            if (name.trim()) {
                const widths = { Beginner: 25, Intermediate: 50, Advanced: 75, Expert: 95 };
                html += `
                    <div class="r-skill-bar-item">
                        <span class="r-skill-bar-name">${name}</span>
                        <div class="r-skill-bar-track"><div class="r-skill-bar-fill" style="width:${widths[level]}%"></div></div>
                        <span class="r-skill-bar-level">${level}</span>
                    </div>`;
            }
        });
    }

    container.innerHTML = html || '<p style="color:#94a3b8;font-size:0.8rem;">No skills added yet.</p>';
}

function updateExperiencePreview() {
    const container = $('#r-experience-list');
    const entries = $$('#experience-entries .entry-card');
    let html = '';

    entries.forEach(entry => {
        const role = entry.querySelector('.exp-role')?.value || '';
        const company = entry.querySelector('.exp-company')?.value || '';
        const duration = entry.querySelector('.exp-duration')?.value || '';
        const desc = entry.querySelector('.exp-desc')?.value || '';

        if (role || company) {
            html += `
                <div class="r-exp-item">
                    <div class="r-exp-top">
                        <span class="r-exp-role">${role}</span>
                        <span class="r-exp-duration">${duration}</span>
                    </div>
                    <div class="r-exp-company">${company}</div>
                    ${desc ? `<div class="r-exp-desc">${desc}</div>` : ''}
                </div>`;
        }
    });

    container.innerHTML = html || '<p style="color:#94a3b8;font-size:0.8rem;">No experience entries yet.</p>';
}

function updateProjectsPreview() {
    const container = $('#r-projects-list');
    const entries = $$('#projects-entries .entry-card');
    let html = '';

    entries.forEach(entry => {
        const name = entry.querySelector('.proj-name')?.value || '';
        const tech = entry.querySelector('.proj-tech')?.value || '';
        const desc = entry.querySelector('.proj-desc')?.value || '';
        const link = entry.querySelector('.proj-link')?.value || '';

        if (name) {
            html += `
                <div class="r-proj-item">
                    <div class="r-proj-name">${name}</div>
                    ${tech ? `<div class="r-proj-tech">${tech}</div>` : ''}
                    ${desc ? `<div class="r-proj-desc">${desc}</div>` : ''}
                    ${link ? `<a class="r-proj-link" href="${link}" target="_blank">${link}</a>` : ''}
                </div>`;
        }
    });

    container.innerHTML = html || '<p style="color:#94a3b8;font-size:0.8rem;">No projects added yet.</p>';
}

function updateCertificationsPreview() {
    const container = $('#r-certifications-list');
    const entries = $$('#certifications-entries .entry-card');
    let html = '';

    entries.forEach(entry => {
        const name = entry.querySelector('.cert-name')?.value || '';
        const issuer = entry.querySelector('.cert-issuer')?.value || '';
        const year = entry.querySelector('.cert-year')?.value || '';

        if (name) {
            html += `
                <div class="r-cert-item">
                    <div>
                        <span class="r-cert-name">${name}</span>
                        ${issuer ? ` — <span class="r-cert-issuer">${issuer}</span>` : ''}
                    </div>
                    ${year ? `<span class="r-cert-year">${year}</span>` : ''}
                </div>`;
        }
    });

    container.innerHTML = html || '<p style="color:#94a3b8;font-size:0.8rem;">No certifications added yet.</p>';
}

// Skill tag cloud toggle
function initQRToggle() {
    const toggle = $('#skill-tagcloud');
    if (toggle) {
        toggle.addEventListener('change', () => {
            updatePreview();
            debounceSave();
        });
    }

    // QR Toggle
    $('#qr-toggle').addEventListener('change', (e) => {
        const qrContainer = $('#r-qr');
        if (e.target.checked) {
            generateQR();
            qrContainer.classList.remove('hidden');
        } else {
            qrContainer.classList.add('hidden');
        }
        debounceSave();
    });
}

// ============================
// QR CODE GENERATOR
// ============================
function generateQR() {
    const qrContainer = $('#r-qr');
    qrContainer.innerHTML = '';

    const portfolioUrl = $('#portfolio')?.value || $('#linkedin')?.value || $('#github')?.value || 'https://example.com';

    if (typeof QRCode !== 'undefined') {
        new QRCode(qrContainer, {
            text: portfolioUrl.startsWith('http') ? portfolioUrl : `https://${portfolioUrl}`,
            width: 60,
            height: 60,
            colorDark: '#1e293b',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
        });
    }
}

// ============================
// SECTION VISIBILITY
// ============================
function initSectionVisibility() {
    $$('.section-vis').forEach(toggle => {
        toggle.addEventListener('change', () => {
            const section = toggle.dataset.section;
            const sectionEl = $(`#r-${section}-section`);
            if (sectionEl) {
                sectionEl.style.display = toggle.checked ? '' : 'none';
            }
            debounceSave();
        });
    });
}

// ============================
// ZOOM CONTROL
// ============================
function initZoom() {
    $('#zoom-in').addEventListener('click', () => {
        if (zoomLevel < 150) {
            zoomLevel += 10;
            applyZoom();
        }
    });

    $('#zoom-out').addEventListener('click', () => {
        if (zoomLevel > 50) {
            zoomLevel -= 10;
            applyZoom();
        }
    });
}

function applyZoom() {
    $('#resume-preview').style.transform = `scale(${zoomLevel / 100})`;
    $('#zoom-level').textContent = `${zoomLevel}%`;
}

// ============================
// ATS KEYWORD CHECKER
// ============================
function initATSChecker() {
    $('#btn-ats').addEventListener('click', () => {
        $('#ats-modal').classList.remove('hidden');
        $('#ats-results').classList.add('hidden');
        $('#ats-jd-input').value = '';
    });

    $('#ats-close').addEventListener('click', () => {
        $('#ats-modal').classList.add('hidden');
    });

    $('#ats-analyze').addEventListener('click', analyzeATS);

    // Close on overlay click
    $('#ats-modal').addEventListener('click', (e) => {
        if (e.target === $('#ats-modal')) {
            $('#ats-modal').classList.add('hidden');
        }
    });
}

function analyzeATS() {
    const jdText = $('#ats-jd-input').value.trim();
    if (!jdText) {
        showToast('Please paste a job description first.', 'error');
        return;
    }

    // Extract keywords from JD
    const stopWords = new Set(['the','a','an','and','or','but','is','are','was','were','be','been','being',
        'have','has','had','do','does','did','will','would','could','should','may','might','shall',
        'can','need','dare','ought','used','to','of','in','for','on','with','at','by','from','as',
        'into','through','during','before','after','above','below','between','out','off','over','under',
        'again','further','then','once','here','there','when','where','why','how','all','both','each',
        'few','more','most','other','some','such','no','nor','not','only','own','same','so','than',
        'too','very','just','because','about','up','its','it','this','that','these','those','i','me',
        'my','myself','we','our','ours','you','your','yours','he','him','his','she','her','they',
        'them','their','which','who','whom','what','able','also','etc','per','via','must','using', 'work',
        'working','experience','year','years','strong','good','well','looking','role','team','company',
        'job','required','requirements','responsibilities','knowledge','understanding','skills','preferred',
        'including','plus','minimum','excellent','ability','based','new','related']);

    const extractKeywords = (text) => {
        const words = text.toLowerCase().replace(/[^a-zA-Z0-9\s+#./]/g, ' ').split(/\s+/);
        const keywords = new Set();

        words.forEach(word => {
            word = word.trim();
            if (word.length > 2 && !stopWords.has(word) && isNaN(word)) {
                keywords.add(word);
            }
        });

        // Also extract multi-word phrases (2-word combos)
        for (let i = 0; i < words.length - 1; i++) {
            const phrase = `${words[i]} ${words[i+1]}`.trim();
            if (phrase.length > 5 && !stopWords.has(words[i]) && !stopWords.has(words[i+1])) {
                keywords.add(phrase);
            }
        }

        return keywords;
    };

    const jdKeywords = extractKeywords(jdText);

    // Get all resume text
    const resumeText = getResumeTextContent().toLowerCase();

    const found = [];
    const missing = [];

    jdKeywords.forEach(keyword => {
        if (resumeText.includes(keyword)) {
            found.push(keyword);
        } else {
            missing.push(keyword);
        }
    });

    // Limit displayed keywords
    const displayFound = found.slice(0, 30);
    const displayMissing = missing.slice(0, 20);

    // Calculate score
    const total = found.length + missing.length;
    const score = total > 0 ? Math.round((found.length / total) * 100) : 0;

    // Display results
    $('#ats-results').classList.remove('hidden');

    // Animate ring
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (score / 100) * circumference;
    $('#ats-ring-fill').style.strokeDashoffset = offset;

    // Color ring based on score
    const ringColor = score >= 70 ? '#34d399' : score >= 40 ? '#fbbf24' : '#fb7185';
    $('#ats-ring-fill').style.stroke = ringColor;

    $('#ats-score-text').textContent = `${score}%`;
    $('#ats-found-count').textContent = `(${found.length})`;
    $('#ats-missing-count').textContent = `(${missing.length})`;

    $('#ats-found-tags').innerHTML = displayFound.map(k => `<span class="ats-tag found">${k}</span>`).join('');
    $('#ats-missing-tags').innerHTML = displayMissing.map(k => `<span class="ats-tag missing">${k}</span>`).join('');
}

function getResumeTextContent() {
    let text = '';
    text += ($('#fullName')?.value || '') + ' ';
    text += ($('#jobTitle')?.value || '') + ' ';
    text += ($('#summary')?.value || '') + ' ';

    $$('.edu-degree, .edu-institution').forEach(el => { text += (el.value || '') + ' '; });
    $$('.skill-name').forEach(el => { text += (el.value || '') + ' '; });
    $$('.exp-role, .exp-company, .exp-desc').forEach(el => { text += (el.value || '') + ' '; });
    $$('.proj-name, .proj-tech, .proj-desc').forEach(el => { text += (el.value || '') + ' '; });
    $$('.cert-name, .cert-issuer').forEach(el => { text += (el.value || '') + ' '; });

    return text;
}

// ============================
// PDF EXPORT
// ============================
function initDownloadButtons() {
    $('#btn-download-pdf').addEventListener('click', downloadPDF);
    $('#btn-download-png').addEventListener('click', downloadPNG);
    $('#btn-print').addEventListener('click', () => window.print());
}

function downloadPDF() {
    const resume = $('#resume-preview');
    const name = $('#fullName')?.value || 'resume';
    const filename = `${name.replace(/\s+/g, '_')}_Resume.pdf`;

    showToast('Generating PDF... 📄');

    // Temporarily reset zoom for export
    const originalTransform = resume.style.transform;
    resume.style.transform = 'scale(1)';

    const options = {
        margin: 0,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(options).from(resume).save().then(() => {
        resume.style.transform = originalTransform;
        fireConfetti();
        showToast('PDF downloaded! 🎉');
    }).catch(() => {
        resume.style.transform = originalTransform;
        showToast('PDF generation failed.', 'error');
    });
}

// ============================
// PNG EXPORT
// ============================
function downloadPNG() {
    const resume = $('#resume-preview');
    const name = $('#fullName')?.value || 'resume';
    const filename = `${name.replace(/\s+/g, '_')}_Resume.png`;

    showToast('Generating PNG... 🖼️');

    const originalTransform = resume.style.transform;
    resume.style.transform = 'scale(1)';

    html2pdf().set({
        image: { type: 'png', quality: 1 },
        html2canvas: { scale: 3, useCORS: true }
    }).from(resume).toCanvas().then(canvas => {
        resume.style.transform = originalTransform;
        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png', 1.0);
        link.click();
        fireConfetti();
        showToast('PNG downloaded! 🎉');
    }).catch(() => {
        resume.style.transform = originalTransform;
        showToast('PNG generation failed.', 'error');
    });
}

// ============================
// CONFETTI ENGINE
// ============================
function fireConfetti() {
    const canvas = $('#confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = [];
    const colors = ['#6366f1', '#10b981', '#f97316', '#ec4899', '#8b5cf6', '#fbbf24', '#34d399', '#38bdf8'];
    const totalPieces = 150;

    for (let i = 0; i < totalPieces; i++) {
        pieces.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height * -1,
            w: Math.random() * 10 + 5,
            h: Math.random() * 6 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 3 + 2,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10,
            opacity: 1
        });
    }

    let frame = 0;
    const maxFrames = 180;

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        pieces.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.05; // gravity
            p.rotation += p.rotationSpeed;

            if (frame > maxFrames - 40) {
                p.opacity -= 0.025;
            }

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = Math.max(0, p.opacity);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });

        frame++;
        if (frame < maxFrames) {
            requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    animate();
}

// ============================
// DRAFT MANAGEMENT (localStorage)
// ============================
function saveDraft() {
    const data = {
        personal: {
            fullName: $('#fullName')?.value || '',
            jobTitle: $('#jobTitle')?.value || '',
            email: $('#email')?.value || '',
            phone: $('#phone')?.value || '',
            location: $('#location')?.value || '',
            linkedin: $('#linkedin')?.value || '',
            github: $('#github')?.value || '',
            portfolio: $('#portfolio')?.value || '',
            summary: $('#summary')?.value || '',
            photo: $('#photo-img')?.src || ''
        },
        education: collectEntries('education'),
        skills: collectSkills(),
        experience: collectExperience(),
        projects: collectProjects(),
        certifications: collectCertifications(),
        settings: {
            template: selectedTemplate,
            accentColor: accentColor,
            tagCloud: $('#skill-tagcloud')?.checked,
            qrEnabled: $('#qr-toggle')?.checked,
            visibility: {}
        }
    };

    // Save visibility
    $$('.section-vis').forEach(toggle => {
        data.settings.visibility[toggle.dataset.section] = toggle.checked;
    });

    localStorage.setItem('rf_draft', JSON.stringify(data));
}

function collectEntries(section) {
    const results = [];
    $$(`#${section}-entries .entry-card`).forEach(card => {
        if (section === 'education') {
            results.push({
                degree: card.querySelector('.edu-degree')?.value || '',
                institution: card.querySelector('.edu-institution')?.value || '',
                year: card.querySelector('.edu-year')?.value || '',
                grade: card.querySelector('.edu-grade')?.value || ''
            });
        }
    });
    return results;
}

function collectSkills() {
    const results = [];
    $$('#skills-entries .entry-card').forEach(card => {
        results.push({
            name: card.querySelector('.skill-name')?.value || '',
            level: card.querySelector('.skill-level')?.value || 'Intermediate'
        });
    });
    return results;
}

function collectExperience() {
    const results = [];
    $$('#experience-entries .entry-card').forEach(card => {
        results.push({
            role: card.querySelector('.exp-role')?.value || '',
            company: card.querySelector('.exp-company')?.value || '',
            duration: card.querySelector('.exp-duration')?.value || '',
            description: card.querySelector('.exp-desc')?.value || ''
        });
    });
    return results;
}

function collectProjects() {
    const results = [];
    $$('#projects-entries .entry-card').forEach(card => {
        results.push({
            name: card.querySelector('.proj-name')?.value || '',
            tech: card.querySelector('.proj-tech')?.value || '',
            description: card.querySelector('.proj-desc')?.value || '',
            link: card.querySelector('.proj-link')?.value || ''
        });
    });
    return results;
}

function collectCertifications() {
    const results = [];
    $$('#certifications-entries .entry-card').forEach(card => {
        results.push({
            name: card.querySelector('.cert-name')?.value || '',
            issuer: card.querySelector('.cert-issuer')?.value || '',
            year: card.querySelector('.cert-year')?.value || ''
        });
    });
    return results;
}

function loadDraft() {
    const saved = localStorage.getItem('rf_draft');
    if (!saved) return;

    try {
        const data = JSON.parse(saved);

        // Personal
        if (data.personal) {
            $('#fullName').value = data.personal.fullName || '';
            $('#jobTitle').value = data.personal.jobTitle || '';
            $('#email').value = data.personal.email || '';
            $('#phone').value = data.personal.phone || '';
            $('#location').value = data.personal.location || '';
            $('#linkedin').value = data.personal.linkedin || '';
            $('#github').value = data.personal.github || '';
            $('#portfolio').value = data.personal.portfolio || '';
            $('#summary').value = data.personal.summary || '';

            if (data.personal.photo && data.personal.photo !== '') {
                $('#photo-img').src = data.personal.photo;
                $('#photo-img').classList.remove('hidden');
                $('.photo-placeholder').classList.add('hidden');
                $('#photo-remove').classList.remove('hidden');
                $('#resume-photo').src = data.personal.photo;
                $('#resume-photo').classList.remove('hidden');
                $('.resume-photo-wrap').classList.add('visible');
            }

            const summaryLen = (data.personal.summary || '').length;
            $('#summary-count').textContent = `${summaryLen}/300`;
        }

        // Education
        if (data.education && data.education.length > 0) {
            loadMultiEntries('education', data.education, (entry, card) => {
                card.querySelector('.edu-degree').value = entry.degree || '';
                card.querySelector('.edu-institution').value = entry.institution || '';
                card.querySelector('.edu-year').value = entry.year || '';
                card.querySelector('.edu-grade').value = entry.grade || '';
            });
        }

        // Skills
        if (data.skills && data.skills.length > 0) {
            loadMultiEntries('skills', data.skills, (entry, card) => {
                card.querySelector('.skill-name').value = entry.name || '';
                card.querySelector('.skill-level').value = entry.level || 'Intermediate';
            });
        }

        // Experience
        if (data.experience && data.experience.length > 0) {
            loadMultiEntries('experience', data.experience, (entry, card) => {
                card.querySelector('.exp-role').value = entry.role || '';
                card.querySelector('.exp-company').value = entry.company || '';
                card.querySelector('.exp-duration').value = entry.duration || '';
                card.querySelector('.exp-desc').value = entry.description || '';
            });
        }

        // Projects
        if (data.projects && data.projects.length > 0) {
            loadMultiEntries('projects', data.projects, (entry, card) => {
                card.querySelector('.proj-name').value = entry.name || '';
                card.querySelector('.proj-tech').value = entry.tech || '';
                card.querySelector('.proj-desc').value = entry.description || '';
                card.querySelector('.proj-link').value = entry.link || '';
            });
        }

        // Certifications
        if (data.certifications && data.certifications.length > 0) {
            loadMultiEntries('certifications', data.certifications, (entry, card) => {
                card.querySelector('.cert-name').value = entry.name || '';
                card.querySelector('.cert-issuer').value = entry.issuer || '';
                card.querySelector('.cert-year').value = entry.year || '';
            });
        }

        // Settings
        if (data.settings) {
            selectedTemplate = data.settings.template || 'modern';
            accentColor = data.settings.accentColor || '#6366f1';

            $('#resume-preview').className = `template-${selectedTemplate}`;
            $$('.tmpl-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.template === selectedTemplate);
            });

            applyAccentColor();

            if (data.settings.tagCloud !== undefined) {
                $('#skill-tagcloud').checked = data.settings.tagCloud;
            }
            if (data.settings.qrEnabled) {
                $('#qr-toggle').checked = true;
                setTimeout(() => {
                    generateQR();
                    $('#r-qr').classList.remove('hidden');
                }, 300);
            }

            if (data.settings.visibility) {
                Object.entries(data.settings.visibility).forEach(([section, visible]) => {
                    const toggle = $(`.section-vis[data-section="${section}"]`);
                    if (toggle) {
                        toggle.checked = visible;
                        const sectionEl = $(`#r-${section}-section`);
                        if (sectionEl) sectionEl.style.display = visible ? '' : 'none';
                    }
                });
            }
        }

        updatePreview();
    } catch (e) {
        console.warn('Failed to load draft:', e);
    }
}

function loadMultiEntries(section, entries, fillFn) {
    const container = $(`#${section}-entries`);
    const existingCards = container.querySelectorAll('.entry-card');

    // Fill first existing card
    if (existingCards.length > 0 && entries.length > 0) {
        fillFn(entries[0], existingCards[0]);
    }

    // Add additional cards
    for (let i = 1; i < entries.length; i++) {
        addEntry(section);
        const cards = container.querySelectorAll('.entry-card');
        const newCard = cards[cards.length - 1];
        fillFn(entries[i], newCard);
    }
}

// ============================
// SAMPLE DATA
// ============================
function initSampleData() {
    $('#btn-autofill').addEventListener('click', fillSampleData);
    $('#btn-clear').addEventListener('click', () => {
        if (confirm('Clear all data? This cannot be undone.')) {
            localStorage.removeItem('rf_draft');
            location.reload();
        }
    });
}

function fillSampleData() {
    $('#fullName').value = 'Ananya Sharma';
    $('#jobTitle').value = 'Full-Stack Developer & AIML Student';
    $('#email').value = 'ananya.sharma@email.com';
    $('#phone').value = '+91 98765 43210';
    $('#location').value = 'Bangalore, Karnataka';
    $('#linkedin').value = 'linkedin.com/in/ananyasharma';
    $('#github').value = 'github.com/ananyadev';
    $('#portfolio').value = 'ananyasharma.dev';
    $('#summary').value = 'Passionate 2nd-year AIML engineering student with hands-on experience in web development, machine learning, and UI/UX design. Built 5+ full-stack projects and completed 3 certifications. Eager to contribute to innovative teams.';
    $('#summary-count').textContent = `${$('#summary').value.length}/300`;

    // Education
    const eduDeg = $$('.edu-degree');
    const eduInst = $$('.edu-institution');
    const eduYear = $$('.edu-year');
    const eduGrade = $$('.edu-grade');
    if (eduDeg[0]) eduDeg[0].value = 'B.E in Artificial Intelligence & Machine Learning';
    if (eduInst[0]) eduInst[0].value = 'RV College of Engineering';
    if (eduYear[0]) eduYear[0].value = '2024 - 2028';
    if (eduGrade[0]) eduGrade[0].value = '9.1 CGPA';

    // Skills
    const skillNames = $$('.skill-name');
    const skillLevels = $$('.skill-level');
    const sampleSkills = [
        { name: 'JavaScript', level: 'Advanced' },
        { name: 'Python', level: 'Advanced' },
        { name: 'React.js', level: 'Intermediate' },
        { name: 'HTML/CSS', level: 'Expert' },
        { name: 'Machine Learning', level: 'Intermediate' }
    ];
    if (skillNames[0]) { skillNames[0].value = sampleSkills[0].name; skillLevels[0].value = sampleSkills[0].level; }
    for (let i = 1; i < sampleSkills.length; i++) {
        addEntry('skills');
        const names = $$('.skill-name');
        const levels = $$('.skill-level');
        names[names.length - 1].value = sampleSkills[i].name;
        levels[levels.length - 1].value = sampleSkills[i].level;
    }

    // Experience
    const expRole = $$('.exp-role');
    const expComp = $$('.exp-company');
    const expDur = $$('.exp-duration');
    const expDesc = $$('.exp-desc');
    if (expRole[0]) expRole[0].value = 'Frontend Development Intern';
    if (expComp[0]) expComp[0].value = 'Infosys Springboard';
    if (expDur[0]) expDur[0].value = 'Jun 2025 - Aug 2025';
    if (expDesc[0]) expDesc[0].value = 'Developed responsive web interfaces using React.js. Collaborated with design team to implement UI/UX improvements. Reduced page load time by 30% through code optimization.';

    // Projects
    const projName = $$('.proj-name');
    const projTech = $$('.proj-tech');
    const projDesc = $$('.proj-desc');
    const projLink = $$('.proj-link');
    if (projName[0]) projName[0].value = 'ResumeForge';
    if (projTech[0]) projTech[0].value = 'HTML5, CSS3, JavaScript';
    if (projDesc[0]) projDesc[0].value = 'Professional resume builder with live preview, 4 templates, PDF/PNG export, and ATS keyword analysis.';
    if (projLink[0]) projLink[0].value = 'github.com/ananyadev/resumeforge';

    // Certifications
    const certName = $$('.cert-name');
    const certIssuer = $$('.cert-issuer');
    const certYear = $$('.cert-year');
    if (certName[0]) certName[0].value = 'Google Cloud Fundamentals';
    if (certIssuer[0]) certIssuer[0].value = 'Google';
    if (certYear[0]) certYear[0].value = '2025';

    updatePreview();
    debounceSave();
    showToast('Sample data filled! ✨');
}

// ============================
// TOAST NOTIFICATION
// ============================
function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 80px;
        left: 50%;
        transform: translateX(-50%) translateY(20px);
        padding: 12px 24px;
        border-radius: 10px;
        font-family: 'Inter', sans-serif;
        font-size: 0.88rem;
        font-weight: 500;
        z-index: 10000;
        animation: toastIn 0.3s ease forwards;
        background: ${type === 'error' ? 'rgba(239,68,68,0.9)' : 'rgba(99,102,241,0.9)'};
        color: white;
        backdrop-filter: blur(10px);
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    `;

    const style = document.createElement('style');
    style.textContent = `
        @keyframes toastIn { from { opacity: 0; transform: translateX(-50%) translateY(20px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
        @keyframes toastOut { from { opacity: 1; transform: translateX(-50%) translateY(0); } to { opacity: 0; transform: translateX(-50%) translateY(20px); } }
    `;
    document.head.appendChild(style);
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// ============================
// DARK / LIGHT THEME TOGGLE
// ============================
function initThemeToggle() {
    const btn = $('#btn-theme');
    const savedTheme = localStorage.getItem('rf_theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        btn.textContent = '☀️';
    }
    btn.addEventListener('click', toggleTheme);
}

function toggleTheme() {
    const btn = $('#btn-theme');
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    btn.textContent = isLight ? '☀️' : '🌙';
    localStorage.setItem('rf_theme', isLight ? 'light' : 'dark');
    showToast(isLight ? 'Light mode activated ☀️' : 'Dark mode activated 🌙');
}

// ============================
// RESUME STRENGTH METER
// ============================
function initStrengthMeter() {
    // Updates are triggered by debounceSave
}

function updateStrengthMeter() {
    let score = 0;
    let maxScore = 0;
    const checks = [
        { val: $('#fullName')?.value, weight: 15, label: 'Name' },
        { val: $('#email')?.value, weight: 10, label: 'Email' },
        { val: $('#phone')?.value, weight: 10, label: 'Phone' },
        { val: $('#jobTitle')?.value, weight: 8, label: 'Job Title' },
        { val: $('#location')?.value, weight: 5, label: 'Location' },
        { val: $('#summary')?.value, weight: 12, label: 'Summary' },
        { val: $('#linkedin')?.value || $('#github')?.value, weight: 5, label: 'Links' },
    ];

    checks.forEach(c => {
        maxScore += c.weight;
        if (c.val && c.val.trim().length > 0) score += c.weight;
    });

    // Education
    const eduCount = $$('.edu-degree').length;
    const eduFilled = Array.from($$('.edu-degree')).filter(e => e.value.trim()).length;
    maxScore += 15;
    if (eduFilled > 0) score += 15;

    // Skills
    const skillFilled = Array.from($$('.skill-name')).filter(e => e.value.trim()).length;
    maxScore += 10;
    if (skillFilled >= 3) score += 10;
    else if (skillFilled > 0) score += 5;

    // Experience or Projects
    const expFilled = Array.from($$('.exp-role')).filter(e => e.value.trim()).length;
    const projFilled = Array.from($$('.proj-name')).filter(e => e.value.trim()).length;
    maxScore += 10;
    if (expFilled > 0 || projFilled > 0) score += 10;

    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const circumference = 2 * Math.PI * 20;
    const offset = circumference - (pct / 100) * circumference;

    const fill = $('#strength-fill');
    const pctEl = $('#strength-pct');
    const label = $('#strength-label');
    const hint = $('#strength-hint');

    if (fill) fill.style.strokeDashoffset = offset;
    if (pctEl) pctEl.textContent = `${pct}%`;

    // Color based on score
    let color = '#fb7185';
    let labelText = 'Needs Work';
    let hintText = 'Fill in required fields to improve';

    if (pct >= 80) { color = '#34d399'; labelText = 'Excellent!'; hintText = 'Your resume looks great!'; }
    else if (pct >= 60) { color = '#10b981'; labelText = 'Good'; hintText = 'Add more details for a stronger resume'; }
    else if (pct >= 40) { color = '#fbbf24'; labelText = 'Getting There'; hintText = 'Add skills and experience sections'; }
    else if (pct >= 20) { color = '#f97316'; labelText = 'Basic'; hintText = 'Fill in education and summary'; }

    if (fill) fill.style.stroke = color;
    if (label) label.textContent = labelText;
    if (hint) hint.textContent = hintText;
}

// ============================
// KEYBOARD SHORTCUTS
// ============================
function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (!e.ctrlKey && !e.metaKey) return;

        switch(e.key.toLowerCase()) {
            case 's':
                e.preventDefault();
                saveDraft();
                showAutoSaveIndicator();
                showToast('Draft saved! 💾');
                break;
            case 'd':
                e.preventDefault();
                downloadPDF();
                break;
            case 'arrowright':
                e.preventDefault();
                if (currentStep < totalSteps - 1 && validateStep(currentStep)) {
                    animateStep('next');
                }
                break;
            case 'arrowleft':
                e.preventDefault();
                if (currentStep > 0) animateStep('prev');
                break;
            case 't':
                e.preventDefault();
                toggleTheme();
                break;
        }
    });
}

// ============================
// SHORTCUTS PANEL TOGGLE
// ============================
function initShortcutsPanel() {
    const btn = $('#btn-shortcuts');
    const panel = $('#shortcuts-panel');
    if (btn && panel) {
        btn.addEventListener('click', () => {
            panel.classList.toggle('hidden');
        });
        document.addEventListener('click', (e) => {
            if (!panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
                panel.classList.add('hidden');
            }
        });
    }
}

// ============================
// AI WRITING TIPS
// ============================
function initAITips() {
    const tipBtn = $('#ai-tip-summary');
    const tipPopup = $('#ai-tip-summary-popup');
    if (tipBtn && tipPopup) {
        tipBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            tipPopup.classList.toggle('hidden');
        });
        document.addEventListener('click', (e) => {
            if (!tipPopup.contains(e.target) && e.target !== tipBtn) {
                tipPopup.classList.add('hidden');
            }
        });
    }
}

// ============================
// WORD COUNT ANALYTICS
// ============================
function updateAnalytics() {
    const text = getResumeTextContent();
    const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
    const chars = text.replace(/\s/g, '').length;
    const readTimeSec = Math.max(1, Math.round((words / 200) * 60));

    const wordsEl = $('#analytics-words');
    const charsEl = $('#analytics-chars');
    const timeEl = $('#analytics-time');

    if (wordsEl) wordsEl.textContent = words;
    if (charsEl) charsEl.textContent = chars;
    if (timeEl) {
        if (readTimeSec >= 60) {
            timeEl.textContent = `${Math.floor(readTimeSec/60)}m ${readTimeSec%60}s`;
        } else {
            timeEl.textContent = `${readTimeSec}s`;
        }
    }
}

// ============================
// AUTO-SAVE INDICATOR
// ============================
function showAutoSaveIndicator() {
    const indicator = $('#autosave-indicator');
    if (indicator) {
        indicator.classList.add('visible');
        setTimeout(() => indicator.classList.remove('visible'), 2000);
    }
}

// ============================
// DRAG & DROP SECTION REORDER
// ============================
function initDragAndDrop() {
    const body = $('#resume-body');
    if (!body) return;

    let draggedEl = null;

    body.addEventListener('dragstart', (e) => {
        const section = e.target.closest('.r-section');
        if (!section) return;
        draggedEl = section;
        section.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', section.dataset.sectionId);
    });

    body.addEventListener('dragend', (e) => {
        const section = e.target.closest('.r-section');
        if (section) section.classList.remove('dragging');
        $$('.r-section.drag-over').forEach(s => s.classList.remove('drag-over'));
        draggedEl = null;
    });

    body.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const target = e.target.closest('.r-section');
        if (target && target !== draggedEl) {
            $$('.r-section.drag-over').forEach(s => s.classList.remove('drag-over'));
            target.classList.add('drag-over');
        }
    });

    body.addEventListener('drop', (e) => {
        e.preventDefault();
        const target = e.target.closest('.r-section');
        if (target && draggedEl && target !== draggedEl) {
            const rect = target.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;
            if (e.clientY < midY) {
                body.insertBefore(draggedEl, target);
            } else {
                body.insertBefore(draggedEl, target.nextSibling);
            }
        }
        $$('.r-section.drag-over').forEach(s => s.classList.remove('drag-over'));
    });
}
