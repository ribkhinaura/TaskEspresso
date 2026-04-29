// ============================================================
// profile.js — Logic untuk halaman profil & progress belajar
// TaskEspresso | Coffee PR Planner
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

    // ===== Subject color map =====
    const SUBJECT_COLORS = {
        'matematika': '#e57373',
        'bahasaindonesia': '#ba68c8',
        'bahasainggris': '#64b5f6',
        'ipas': '#4db6ac',
        'dasarrpl': '#ffb74d',
        'informatika': '#81c784',
        'kodingkecerdasanartifisial': '#f06292',
        'lainnya': '#AF8F6F',
    };

    function getSubjectColor(subject) {
        if (!subject) return SUBJECT_COLORS['lainnya'];
        const key = subject.toLowerCase().replace(/[^a-z0-9]/g, '');
        return SUBJECT_COLORS[key] || SUBJECT_COLORS['lainnya'];
    }

    // ===== Load Data =====
    const prs = JSON.parse(localStorage.getItem('coffeePlannerPRs')) || [];
    const profile = JSON.parse(localStorage.getItem('taskEspressoProfile')) || {};

    // ===== Render Profile Info =====
    function renderProfile() {
        document.getElementById('display-name').textContent = profile.name || 'Nama Kamu';
        document.getElementById('display-class').innerHTML =
            `<i class="fa-solid fa-school"></i> ${profile.kelas || 'Kelas —'}`;
        document.getElementById('display-motto').textContent =
            profile.motto ? `"${profile.motto}"` : '"Tambahkan motto belajarmu di sini..."';

        if (profile.avatarSrc) {
            const avatarEl = document.getElementById('avatar-display');
            avatarEl.innerHTML = `<img src="${profile.avatarSrc}" alt="avatar">`;
        }

        // Pre-fill form
        document.getElementById('input-name').value = profile.name || '';
        document.getElementById('input-class').value = profile.kelas || '';
        document.getElementById('input-motto').value = profile.motto || '';
    }

    const profileForm = document.getElementById('profile-form');

    profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const payload = {
            action: 'updateProfile', // Kunci untuk Apps Script
            id: "USER_01",
            nama: document.getElementById('input-nama').value,
            kelas: document.getElementById('input-kelas').value,
            bio: document.getElementById('input-bio').value,
            fotoUrl: document.getElementById('img-preview').src // Base64 foto
        };

        try {
            const res = await fetch(APPS_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.status === 'success') alert('Profil Terupdate!');
        } catch (err) { console.error(err); }
    });

    // ===== Stats =====
    function renderStats() {
        const total = prs.length;
        const done = prs.filter(p => p.isDone).length;
        const pending = total - done;

        document.getElementById('stat-total').textContent = total;
        document.getElementById('stat-done').textContent = done;
        document.getElementById('stat-pending').textContent = pending;

        // Streak: count consecutive days with at least 1 completed PR (simplified: consecutive calendar days from today going back)
        const todayStr = new Date().toLocaleDateString('en-CA');
        const doneDates = [...new Set(prs.filter(p => p.isDone).map(p => p.date))].sort().reverse();
        let streak = 0;
        let checkDate = new Date(todayStr);
        for (let d of doneDates) {
            const checkStr = checkDate.toLocaleDateString('en-CA');
            if (d === checkStr) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else if (d < checkStr) break;
        }
        document.getElementById('stat-streak').textContent = streak;
    }

    // ===== Progress Ring =====
    function renderProgressRing() {
        const total = prs.length;
        const done = prs.filter(p => p.isDone).length;
        const pct = total === 0 ? 0 : Math.round((done / total) * 100);
        const circumference = 314.16; // 2 * PI * 50
        const offset = circumference - (pct / 100) * circumference;

        document.getElementById('ring-pct').textContent = `${pct}%`;
        document.getElementById('ring-fill').style.strokeDashoffset = offset;

        let caption = 'Yuk mulai kerjakan PR-mu! ☕';
        if (pct === 100) caption = 'Luar biasa! Semua PR sudah selesai! 🎉';
        else if (pct >= 75) caption = 'Hampir selesai! Tetap semangat! 💪';
        else if (pct >= 50) caption = 'Setengah jalan, terus maju! 🚀';
        else if (pct >= 25) caption = 'Sudah mulai bagus, lanjutkan! ✨';
        document.getElementById('progress-caption').textContent = caption;
    }

    // ===== Subject Progress Bars =====
    function renderSubjectProgress() {
        const list = document.getElementById('subject-progress-list');
        if (prs.length === 0) {
            list.innerHTML = '<p class="empty-msg">Belum ada data PR. Tambahkan PR baru di Kalender!</p>';
            return;
        }

        // Group by subject
        const subjectMap = {};
        prs.forEach(p => {
            const subj = p.subject || 'Lainnya';
            if (!subjectMap[subj]) subjectMap[subj] = { total: 0, done: 0 };
            subjectMap[subj].total++;
            if (p.isDone) subjectMap[subj].done++;
        });

        list.innerHTML = '';
        Object.entries(subjectMap).sort((a, b) => b[1].total - a[1].total).forEach(([subj, data]) => {
            const pct = Math.round((data.done / data.total) * 100);
            const color = getSubjectColor(subj);
            const row = document.createElement('div');
            row.classList.add('subject-prog-row');
            row.innerHTML = `
                <div class="subject-prog-header">
                    <span class="subject-prog-name">
                        <span class="subject-dot" style="background:${color}"></span>
                        ${subj}
                    </span>
                    <span class="subject-prog-count">${data.done}/${data.total} selesai</span>
                </div>
                <div class="subject-bar-bg">
                    <div class="subject-bar-fill" style="width:${pct}%; background:${color};"></div>
                </div>`;
            list.appendChild(row);
        });
    }

    // ===== Activity Feed =====
    function renderActivity() {
        const actList = document.getElementById('activity-list');
        // Show last 5 PRs sorted by recency (id = timestamp)
        const recent = [...prs].sort((a, b) => parseInt(b.id) - parseInt(a.id)).slice(0, 5);
        if (recent.length === 0) {
            actList.innerHTML = '<li class="empty-msg">Belum ada aktivitas.</li>';
            return;
        }
        actList.innerHTML = '';
        recent.forEach(pr => {
            const color = getSubjectColor(pr.subject);
            const li = document.createElement('li');
            li.classList.add('activity-item');
            const ts = parseInt(pr.id);
            const timeStr = new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
            li.innerHTML = `
                <span class="activity-icon" style="background:${color}22; color:${color}">
                    <i class="fa-solid ${pr.isDone ? 'fa-circle-check' : 'fa-clipboard'}"></i>
                </span>
                <div class="activity-text">
                    <strong>${pr.title}</strong><br>
                    ${pr.subject} — ${pr.isDone ? '<span style="color:#4caf50;font-weight:600;">Selesai ✓</span>' : 'Belum selesai'}
                    <span class="activity-time">Ditambahkan ${timeStr}</span>
                </div>`;
            actList.appendChild(li);
        });
    }

    // ===== Upcoming PRs Widget =====
    function renderUpcomingWidget() {
        const list = document.getElementById('upcoming-widget-list');
        const todayStr = new Date().toLocaleDateString('en-CA');
        const upcoming = prs
            .filter(p => p.date >= todayStr && !p.isDone)
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(0, 5);

        if (upcoming.length === 0) {
            list.innerHTML = '<li class="empty-msg">Tidak ada PR mendatang yang belum selesai. Mantap! ☕</li>';
            return;
        }
        list.innerHTML = '';
        upcoming.forEach(pr => {
            const color = getSubjectColor(pr.subject);
            const li = document.createElement('li');
            li.classList.add('uw-item');
            li.style.borderLeftColor = color;

            const dateObj = new Date(pr.date);
            const today = new Date(); today.setHours(0, 0, 0, 0);
            dateObj.setHours(0, 0, 0, 0);
            const diffDays = Math.round((dateObj - today) / (1000 * 60 * 60 * 24));
            let dateLabel = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
            if (diffDays === 0) dateLabel = 'Hari ini!';
            else if (diffDays === 1) dateLabel = 'Besok';

            li.innerHTML = `
                <span class="uw-subject-dot" style="background:${color}"></span>
                <div class="uw-info">
                    <div class="uw-title">${pr.title}</div>
                    <div class="uw-subject">${pr.subject}</div>
                </div>
                <span class="uw-date-badge ${diffDays <= 1 ? 'urgent' : ''}">
                    <i class="fa-regular fa-calendar"></i> ${dateLabel}
                </span>`;

            li.addEventListener('click', () => { window.location.href = 'index.html'; });
            list.appendChild(li);
        });
    }

    // ===== Profile Form =====
    const editModal = document.getElementById('edit-modal');
    document.getElementById('edit-profile-btn').addEventListener('click', () => {
        editModal.classList.remove('hidden');
    });
    document.getElementById('close-edit-modal').addEventListener('click', () => {
        editModal.classList.add('hidden');
    });
    window.addEventListener('click', (e) => {
        if (e.target === editModal) editModal.classList.add('hidden');
    });

    document.getElementById('profile-form').addEventListener('submit', (e) => {
        e.preventDefault();
        profile.name = document.getElementById('input-name').value.trim();
        profile.kelas = document.getElementById('input-class').value.trim();
        profile.motto = document.getElementById('input-motto').value.trim();
        localStorage.setItem('taskEspressoProfile', JSON.stringify(profile));
        renderProfile();
        editModal.classList.add('hidden');
    });

    // ===== Avatar Upload =====
    document.getElementById('avatar-upload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            profile.avatarSrc = ev.target.result;
            localStorage.setItem('taskEspressoProfile', JSON.stringify(profile));
            document.getElementById('avatar-display').innerHTML = `<img src="${ev.target.result}" alt="avatar">`;
        };
        reader.readAsDataURL(file);
    });

    // ===== Initialize =====
    renderProfile();
    renderStats();
    renderProgressRing();
    renderSubjectProgress();
    renderActivity();
    renderUpcomingWidget();
});
