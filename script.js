document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let currentDate = new Date();
    // Retrieve PRs from local storage, default to empty array
    let prs = JSON.parse(localStorage.getItem('coffeePlannerPRs')) || [];
    let selectedPRId = null; // for viewing details/deleting

    // --- DOM Elements ---
    const monthYearDisplay = document.getElementById('current-month-year');
    const calendarDays = document.getElementById('calendar-days');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const upcomingList = document.getElementById('upcoming-list');

    const addPrBtn = document.getElementById('add-pr-btn');
    const prModal = document.getElementById('pr-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const prForm = document.getElementById('pr-form');

    const detailModal = document.getElementById('detail-modal');
    const closeDetailModalBtn = document.getElementById('close-detail-modal');
    const deletePrBtn = document.getElementById('delete-pr-btn');
    const toggleDoneBtn = document.getElementById('toggle-done-btn');
    const detailStatus = document.getElementById('detail-status');

    // --- Functions ---
    function savePRs() {
        localStorage.setItem('coffeePlannerPRs', JSON.stringify(prs));
    }

    function renderCalendar() {
        calendarDays.innerHTML = '';

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1).getDay(); // 0 (Sun) to 6 (Sat)
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();

        const monthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];

        monthYearDisplay.textContent = `${monthNames[month]} ${year}`;

        // Render Previous Month Days
        for (let i = firstDay; i > 0; i--) {
            const dayCell = document.createElement('div');
            dayCell.classList.add('day-cell', 'other-month');
            dayCell.innerHTML = `<div class="day-number">${daysInPrevMonth - i + 1}</div>`;
            calendarDays.appendChild(dayCell);
        }

        // Render Current Month Days
        const today = new Date();
        // Today string purely for styling comparison
        const isCurrentMonth = month === today.getMonth() && year === today.getFullYear();

        for (let i = 1; i <= daysInMonth; i++) {
            const dayCell = document.createElement('div');
            dayCell.classList.add('day-cell');

            // YYYY-MM-DD
            const cellDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;

            if (isCurrentMonth && i === today.getDate()) {
                dayCell.classList.add('today');
            }

            const numberDiv = document.createElement('div');
            numberDiv.classList.add('day-number');
            numberDiv.textContent = i;
            dayCell.appendChild(numberDiv);

            const chipsContainer = document.createElement('div');
            chipsContainer.classList.add('pr-chips');

            // Find PRs for this day
            const dayPRs = prs.filter(pr => pr.date === cellDateStr);
            dayPRs.forEach(pr => {
                const chip = document.createElement('div');
                chip.classList.add('pr-chip');
                // Add subject class for color coding
                const subjectClass = pr.subject ? pr.subject.toLowerCase().replace(/[^a-z0-9]/g, '') : 'lainnya';
                chip.classList.add(`subject-${subjectClass}`);
                // Check if it's past due or due soon
                const prDateObj = new Date(pr.date);
                prDateObj.setHours(0, 0, 0, 0);
                const todayObj = new Date();
                todayObj.setHours(0, 0, 0, 0);

                if (pr.isDone) {
                    chip.classList.add('chip-done');
                } else if (prDateObj.getTime() === todayObj.getTime()) {
                    chip.classList.add('chip-urgent'); // highlight if due today
                }

                chip.textContent = pr.title;
                chip.title = `${pr.subject}: ${pr.title}`;

                // Click on chip to view detail
                chip.addEventListener('click', (e) => {
                    e.stopPropagation(); // prevent clicking the cell
                    openDetailModal(pr);
                });

                chipsContainer.appendChild(chip);
            });

            dayCell.appendChild(chipsContainer);

            // Click on day to add PR
            dayCell.addEventListener('click', () => {
                document.getElementById('pr-date').value = cellDateStr;
                openAddModal();
            });

            calendarDays.appendChild(dayCell);
        }

        // Next month days to fill grid (maintain 6 rows)
        const totalCells = calendarDays.children.length;
        const remainingCells = 42 - totalCells; // 6 rows * 7 days

        for (let i = 1; i <= remainingCells; i++) {
            const dayCell = document.createElement('div');
            dayCell.classList.add('day-cell', 'other-month');
            dayCell.innerHTML = `<div class="day-number">${i}</div>`;
            calendarDays.appendChild(dayCell);
        }

        renderUpcomingPRs();
    }

    function renderUpcomingPRs() {
        upcomingList.innerHTML = '';

        // Find upcoming PRs (today and future)
        const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

        const upcoming = prs
            .filter(pr => pr.date >= todayStr)
            .sort((a, b) => new Date(a.date) - new Date(b.date));

        if (upcoming.length === 0) {
            upcomingList.innerHTML = '<li style="text-align: center; opacity: 0.7; font-size: 0.95rem; margin-top: 2rem;">Asik! Tidak ada PR mendatang.</li>';
            return;
        }

        upcoming.forEach(pr => {
            const li = document.createElement('li');
            li.classList.add('pr-card');

            if (pr.isDone) {
                li.classList.add('done');
            } else {
                const subjectClass = pr.subject ? pr.subject.toLowerCase().replace(/[^a-z0-9]/g, '') : 'lainnya';
                li.classList.add(`card-${subjectClass}`);
            }

            const dateObj = new Date(pr.date);
            const options = { weekday: 'long', day: 'numeric', month: 'short' };
            const formattedDate = dateObj.toLocaleDateString('id-ID', options);

            li.innerHTML = `
                <h3>${pr.title}</h3>
                <p>${pr.subject}</p>
                <div class="date-badge"><i class="fa-regular fa-calendar"></i> ${formattedDate}</div>
            `;

            li.addEventListener('click', () => {
                // Focus calendar to that month
                const [y, m] = pr.date.split('-');
                currentDate.setFullYear(parseInt(y), parseInt(m) - 1, 1);
                renderCalendar();
                openDetailModal(pr);
            });

            upcomingList.appendChild(li);
        });
    }

    function openAddModal() {
        prModal.classList.remove('hidden');
        if (!document.getElementById('pr-date').value) {
            // default to today
            document.getElementById('pr-date').value = new Date().toLocaleDateString('en-CA');
        }
        document.getElementById('pr-title').focus();
    }

    function closeAddModal() {
        prModal.classList.add('hidden');
        prForm.reset();
        document.getElementById('pr-date').value = '';
    }

    function openDetailModal(pr) {
        selectedPRId = pr.id;
        document.getElementById('detail-title').textContent = pr.title;
        document.getElementById('detail-subject').textContent = pr.subject;

        if (pr.isDone) {
            detailStatus.textContent = 'Selesai';
            detailStatus.className = 'detail-status-badge badge-done';
            toggleDoneBtn.classList.add('is-done');
            toggleDoneBtn.innerHTML = '<i class="fa-solid fa-rotate-left"></i> <span>Batal Selesai</span>';
        } else {
            detailStatus.textContent = 'Belum Selesai';
            detailStatus.className = 'detail-status-badge badge-pending';
            toggleDoneBtn.classList.remove('is-done');
            toggleDoneBtn.innerHTML = '<i class="fa-solid fa-check"></i> <span>Tandai Selesai</span>';
        }

        const dateObj = new Date(pr.date);
        document.getElementById('detail-date').textContent = dateObj.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

        document.getElementById('detail-desc').textContent = pr.desc || '- Tidak ada catatan -';

        detailModal.classList.remove('hidden');
    }

    function closeDetailModal() {
        detailModal.classList.add('hidden');
        selectedPRId = null;
    }

    // --- Event Listeners ---
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    addPrBtn.addEventListener('click', openAddModal);
    closeModalBtn.addEventListener('click', closeAddModal);

    closeDetailModalBtn.addEventListener('click', closeDetailModal);

    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === prModal) closeAddModal();
        if (e.target === detailModal) closeDetailModal();
    });

    // Form Submit (Add New PR)
    prForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const title = document.getElementById('pr-title').value;
        const subject = document.getElementById('pr-subject').value;
        const date = document.getElementById('pr-date').value;
        const desc = document.getElementById('pr-desc').value;

        const newPR = {
            id: Date.now().toString(),
            title,
            subject,
            date,
            desc,
            isDone: false
        };

        prs.push(newPR);
        savePRs();
        closeAddModal();

        // Ensure calendar shows the month we just added to
        const [y, m] = date.split('-');
        currentDate.setFullYear(parseInt(y), parseInt(m) - 1, 1);
        renderCalendar();
    });

    // Toggle Done PR
    toggleDoneBtn.addEventListener('click', () => {
        if (selectedPRId) {
            const prIndex = prs.findIndex(p => p.id === selectedPRId);
            if (prIndex > -1) {
                prs[prIndex].isDone = !prs[prIndex].isDone;
                savePRs();
                openDetailModal(prs[prIndex]); // refresh modal
                renderCalendar(); // refresh calendar & list
            }
        }
    });

    // Delete PR
    deletePrBtn.addEventListener('click', () => {
        if (selectedPRId && confirm('Apakah kamu yakin ingin menghapus PR ini?')) {
            prs = prs.filter(pr => pr.id !== selectedPRId);
            savePRs();
            closeDetailModal();
            renderCalendar();
        }
    });

    // Week vs Month views (stub)
    const viewMonthBtn = document.getElementById('view-month');
    const viewWeekBtn = document.getElementById('view-week');

    viewWeekBtn.addEventListener('click', () => {
        alert('Fitur tampilan mingguan akan segera hadir!');
    });

    // --- Initialize ---
    renderCalendar();
    // Logika simpan PR baru
    async function simpanTugasKeCloud(tugasObj) {
        const payload = {
            action: 'tambahTugas', // Kunci untuk Apps Script
            ...tugasObj
        };

        try {
            await fetch(APPS_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            console.log("Tugas tersinkron ke Spreadsheet");
        } catch (err) {
            console.error("Gagal sinkron tugas:", err);
        }
    }
});
