// ============================================================
// materi.js — Logic untuk halaman Bank Materi
// TaskEspresso | Coffee PR Planner
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

    // ===== URL Apps Script (Database & Drive) =====
    const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbweGxVvA5kyUctC8k5QGF7Govvtd3Qxd8GED6ZnnkMXQKGqcbGQFzuBV9lc5YUxA_Wr/exec';

    // Helper untuk convert File ke Base64
    function getBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    }

    // ===== Subject color palette =====
    const SUBJECT_COLORS = {
        'matematika': '#e57373',
        'bahasaindonesia': '#ba68c8',
        'bahasainggris': '#64b5f6',
        'ipas': '#4db6ac',
        'dasarrpl': '#ffb74d',
        'informatika': '#81c784',
        'kodingkecerdasanartifisial': '#f06292',
    };
    const DEFAULT_COLOR = '#AF8F6F';

    function getSubjectColor(subject) {
        if (!subject) return DEFAULT_COLOR;
        const key = subject.toLowerCase().replace(/[^a-z0-9]/g, '');
        return SUBJECT_COLORS[key] || DEFAULT_COLOR;
    }

    // ===== State =====
    let materis = JSON.parse(localStorage.getItem('taskEspressoMateris')) || [];
    let activeSubject = 'all';
    let searchQuery = '';
    let sortMode = 'newest';
    let selectedMateriId = null;

    function saveMateris() {
        localStorage.setItem('taskEspressoMateris', JSON.stringify(materis));
    }

    // ===== DOM References =====
    const materiGrid = document.getElementById('materi-grid');
    const emptyState = document.getElementById('empty-materi');
    const subjectFilterList = document.getElementById('subject-filter-list');
    const searchInput = document.getElementById('search-materi');
    const sortSelect = document.getElementById('sort-materi');

    // Modals
    const materiModal = document.getElementById('materi-modal');
    const detailMateriModal = document.getElementById('detail-materi-modal');
    const materiForm = document.getElementById('materi-form');

    // ===== Render Sidebar Filters =====
    function renderSidebarFilters() {
        // Count per subject
        const subjectCounts = {};
        materis.forEach(m => {
            const s = m.subject || 'Lainnya';
            subjectCounts[s] = (subjectCounts[s] || 0) + 1;
        });

        // Update "all" count
        document.getElementById('sf-count-all').textContent = materis.length;

        // Remove old dynamic buttons
        const existing = subjectFilterList.querySelectorAll('.dynamic-sf');
        existing.forEach(el => el.remove());

        Object.entries(subjectCounts).sort().forEach(([subj, cnt]) => {
            const color = getSubjectColor(subj);
            const li = document.createElement('li');
            li.classList.add('dynamic-sf');
            const btn = document.createElement('button');
            btn.classList.add('subject-filter-btn');
            if (activeSubject === subj) btn.classList.add('active');
            btn.dataset.subject = subj;
            btn.innerHTML = `
                <span class="sf-dot" style="background:${color}"></span>
                ${subj}
                <span class="sf-count">${cnt}</span>`;
            btn.addEventListener('click', () => setFilter(subj));
            li.appendChild(btn);
            subjectFilterList.appendChild(li);
        });

        // Re-mark active on 'all' button
        const allBtn = subjectFilterList.querySelector('[data-subject="all"]');
        if (allBtn) allBtn.classList.toggle('active', activeSubject === 'all');
    }

    // ===== Filter Logic =====
    function setFilter(subject) {
        activeSubject = subject;
        renderSidebarFilters();
        renderGrid();
    }

    // ===== Render Grid =====
    function renderGrid() {
        let list = [...materis];

        // Filter by subject
        if (activeSubject !== 'all') {
            list = list.filter(m => m.subject === activeSubject);
        }

        // Filter by search
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(m =>
                m.judul.toLowerCase().includes(q) ||
                m.isi.toLowerCase().includes(q) ||
                (m.tags || []).some(t => t.toLowerCase().includes(q))
            );
        }

        // Sort
        if (sortMode === 'newest') list.sort((a, b) => parseInt(b.id) - parseInt(a.id));
        else if (sortMode === 'oldest') list.sort((a, b) => parseInt(a.id) - parseInt(b.id));
        else if (sortMode === 'az') list.sort((a, b) => a.judul.localeCompare(b.judul));

        materiGrid.innerHTML = '';

        if (list.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        }
        emptyState.classList.add('hidden');

        list.forEach(m => {
            const color = getSubjectColor(m.subject);
            const card = document.createElement('div');
            card.classList.add('materi-card');
            card.style.setProperty('--card-accent', color);

            const dateStr = new Date(parseInt(m.id)).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

            const tagsHtml = (m.tags || []).slice(0, 3).map(t =>
                `<span class="mc-tag">#${t}</span>`
            ).join('');

            card.innerHTML = `
                <span class="mc-subject-badge" style="background:${color}22; color:${color};">
                    ${m.subject || 'Lainnya'}
                </span>
                <div class="mc-title">${m.judul}</div>
                <div class="mc-preview">${m.isi}</div>
                <div class="mc-footer">
                    <div class="mc-tags">${tagsHtml}</div>
                    <span class="mc-date">${dateStr}</span>
                </div>`;

            card.addEventListener('click', () => openDetailModal(m));
            materiGrid.appendChild(card);
        });
    }

    // ===== Add / Edit Modal =====
    function openAddModal(editMateri = null) {
        document.getElementById('modal-materi-title').textContent =
            editMateri ? 'Edit Materi' : 'Tambah Materi Baru';
        document.getElementById('materi-edit-id').value = editMateri ? editMateri.id : '';
        document.getElementById('materi-judul').value = editMateri ? editMateri.judul : '';
        document.getElementById('materi-subject').value = editMateri ? editMateri.subject : '';
        document.getElementById('materi-isi').value = editMateri ? editMateri.isi : '';
        document.getElementById('materi-tags').value = editMateri ? (editMateri.tags || []).join(', ') : '';

        // Reset file input saat modal dibuka
        const fileInput = document.getElementById('materi-file');
        if (fileInput) fileInput.value = '';

        materiModal.classList.remove('hidden');
        setTimeout(() => document.getElementById('materi-judul').focus(), 100);
    }

    function closeAddModal() {
        materiModal.classList.add('hidden');
        materiForm.reset();
    }

    // ===== Detail Modal =====
    function openDetailModal(m) {
        selectedMateriId = m.id;
        const color = getSubjectColor(m.subject);
        document.getElementById('dm-title').textContent = m.judul;

        const badge = document.getElementById('dm-subject-badge');
        badge.textContent = m.subject || 'Lainnya';
        badge.style.background = color + '22';
        badge.style.color = color;

        const dateStr = new Date(parseInt(m.id)).toLocaleDateString('id-ID', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
        document.getElementById('dm-date').textContent = dateStr;
        document.getElementById('dm-isi').textContent = m.isi;

        const tagsEl = document.getElementById('dm-tags');
        tagsEl.innerHTML = (m.tags || []).map(t =>
            `<span class="dm-tag">#${t}</span>`
        ).join('');

        // Tampilkan tombol file jika URL tersedia
        const fileContainer = document.getElementById('dm-file-container');
        const fileLink = document.getElementById('dm-file-link');
        if (fileContainer && fileLink) {
            if (m.fileUrl && m.fileUrl.trim() !== "") {
                fileContainer.style.display = 'block';
                fileLink.href = m.fileUrl;
            } else {
                fileContainer.style.display = 'none';
            }
        }

        detailMateriModal.classList.remove('hidden');
    }

    function closeDetailModal() {
        detailMateriModal.classList.add('hidden');
        selectedMateriId = null;
    }

    // ===== Event Listeners =====
    document.getElementById('add-materi-btn').addEventListener('click', () => openAddModal());
    document.getElementById('close-materi-modal').addEventListener('click', closeAddModal);
    document.getElementById('materi-cancel-btn').addEventListener('click', closeAddModal);
    document.getElementById('close-detail-materi-modal').addEventListener('click', closeDetailModal);

    window.addEventListener('click', (e) => {
        if (e.target === materiModal) closeAddModal();
        if (e.target === detailMateriModal) closeDetailModal();
    });

    // Form Submit (Dengan Logika Upload Database)
    materiForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = materiForm.querySelector('.submit-btn') || document.querySelector('#materi-form button[type="submit"]');
        const fileStatus = document.getElementById('file-status');

        const editId = document.getElementById('materi-edit-id').value;
        const judul = document.getElementById('materi-judul').value.trim();
        const subject = document.getElementById('materi-subject').value;
        const isi = document.getElementById('materi-isi').value.trim();
        const tagsRaw = document.getElementById('materi-tags').value;
        const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);
        const fileInput = document.getElementById('materi-file');

        const materiId = editId ? editId : Date.now().toString();

        // UI Loading State
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Menyimpan...';
        }
        if (fileInput && fileInput.files.length > 0 && fileStatus) {
            fileStatus.style.display = 'block';
        }

        let fileData = null;
        let fileName = null;
        let finalFileUrl = "";

        // Proses konversi file jika ada
        if (fileInput && fileInput.files.length > 0) {
            const file = fileInput.files[0];
            try {
                fileData = await getBase64(file);
                fileName = file.name;
            } catch (err) {
                console.error("Gagal membaca file", err);
            }
        }

        // Siapkan payload
        const payload = {
            id: materiId,
            judul: judul,
            subject: subject,
            isi: isi,
            tags: tags,
            fileName: fileName,
            fileData: fileData
        };

        try {
            // POST ke Apps Script
            const response = await fetch(APPS_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            const result = await response.json();

            if (result.status === 'success') {
                finalFileUrl = result.fileUrl;
            }
        } catch (error) {
            console.error("Error saving to database:", error);
            // Tetap berlanjut agar bisa disimpan ke localStorage secara fallback
        }

        if (editId) {
            // Edit existing
            const idx = materis.findIndex(m => m.id === editId);
            if (idx > -1) {
                // Pertahankan URL file lama jika tidak ada file baru yang diupload
                const existingUrl = materis[idx].fileUrl || "";
                materis[idx] = {
                    ...materis[idx],
                    judul,
                    subject,
                    isi,
                    tags,
                    fileUrl: finalFileUrl || existingUrl
                };
            }
        } else {
            // New
            materis.push({
                id: materiId,
                judul,
                subject,
                isi,
                tags,
                fileUrl: finalFileUrl
            });
        }

        saveMateris();
        closeAddModal();
        renderSidebarFilters();
        renderGrid();

        // Reset UI State
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Simpan Materi';
        }
        if (fileStatus) fileStatus.style.display = 'none';
        if (fileInput) fileInput.value = '';
    });

    // Edit from detail modal
    document.getElementById('dm-edit-btn').addEventListener('click', () => {
        const m = materis.find(x => x.id === selectedMateriId);
        if (m) {
            closeDetailModal();
            openAddModal(m);
        }
    });

    // Delete from detail modal
    document.getElementById('dm-delete-btn').addEventListener('click', () => {
        if (selectedMateriId && confirm('Hapus materi ini secara permanen?')) {
            materis = materis.filter(m => m.id !== selectedMateriId);
            saveMateris();
            closeDetailModal();
            renderSidebarFilters();
            renderGrid();
        }
    });

    // Search
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderGrid();
    });

    // Sort
    sortSelect.addEventListener('change', (e) => {
        sortMode = e.target.value;
        renderGrid();
    });

    // All filter button
    subjectFilterList.querySelector('[data-subject="all"]').addEventListener('click', () => setFilter('all'));

    // ===== Initialize =====
    renderSidebarFilters();
    renderGrid();
});