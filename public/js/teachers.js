document.addEventListener('DOMContentLoaded', async () => {
    const listContainer = document.getElementById('teachersList');
    const filterBtns = document.querySelectorAll('.filter-btn');
    let allTeachers = [];

    async function loadTeachers() {
        try {
            const response = await fetch('/api/teachers');
            const data = await response.json();
            if (data.success) {
                allTeachers = data.teachers;
                displayTeachers(allTeachers);
            } else {
                listContainer.innerHTML = '<div style="grid-column: 1/-1; color: red; text-align: center;">فشل تحميل البيانات.</div>';
            }
        } catch (error) {
            console.error('Error:', error);
            listContainer.innerHTML = '<div style="grid-column: 1/-1; color: red; text-align: center;">حدث خطأ في الاتصال بالخادم.</div>';
        }
    }

    function displayTeachers(teachers) {
        if (teachers.length === 0) {
            listContainer.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 2rem;">لا يوجد أساتذة مضافين حالياً.</div>';
            return;
        }

        listContainer.innerHTML = teachers.map(t => `
            <div class="teacher-card">
                <span class="branch-badge">${t.branch}</span>
                <h3 class="teacher-name">${t.name}</h3>
                <span class="teacher-subject">${t.subject}</span>
                <div class="teacher-sessions">
                    <strong>المواعيد:</strong><br>
                    ${t.sessions || 'سيتم الإعلان عنها قريباً'}
                </div>
            </div>
        `).join('');
    }

    // Filtering logic
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const branch = btn.dataset.branch;
            if (branch === 'all') {
                displayTeachers(allTeachers);
            } else {
                const filtered = allTeachers.filter(t => t.branch === branch || t.branch === 'الفرعين معا');
                displayTeachers(filtered);
            }
        });
    });

    loadTeachers();
});
