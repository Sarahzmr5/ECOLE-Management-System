// Admin Actions Script
let currentStudentBranch = 'all';
let currentSearchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Branch Filtering Logic for Students
    const studentFilterBtns = document.querySelectorAll('.student-filter');
    studentFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            studentFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            currentStudentBranch = btn.dataset.branch;
            applyStudentFilter();
        });
    });

    // 2. Search Logic for Students
    const searchInput = document.getElementById('studentSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchQuery = e.target.value.toLowerCase().trim();
            applyStudentFilter();
        });
    }
});

function applyStudentFilter() {
    if (!window.adminStudentsList) return;
    
    let filtered = window.adminStudentsList;

    // Filter by branch
    if (currentStudentBranch !== 'all') {
        filtered = filtered.filter(s => s.branch === currentStudentBranch);
    }

    // Filter by search query
    if (currentSearchQuery) {
        filtered = filtered.filter(s => {
            const fullName = `${s.first_name} ${s.last_name}`.toLowerCase();
            const personalPhone = (s.personal_phone || '').toLowerCase();
            const guardianPhone = (s.guardian_phone || '').toLowerCase();
            
            return fullName.includes(currentSearchQuery) || 
                   personalPhone.includes(currentSearchQuery) || 
                   guardianPhone.includes(currentSearchQuery);
        });
    }

    renderTable(filtered);
}

// 1. Handle Login
const loginForm = document.getElementById('adminLoginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(loginForm);
        const data = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const result = await response.json();

            if (response.ok && result.success) {
                localStorage.setItem('adminToken', result.token);
                window.location.href = 'admin-dashboard.html';
            } else {
                Swal.fire('خطأ!', result.message, 'error');
            }
        } catch (error) {
            Swal.fire('خطأ!', 'فشل الاتصال بالخادم', 'error');
        }
    });
}

// 2. Load Students in Dashboard
async function loadStudents() {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'admin-login.html';
        return;
    }

    try {
        const response = await fetch('/api/admin/students', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();

        if (response.ok && result.success) {
            window.adminStudentsList = result.students;
            applyStudentFilter();
        } else {
            // Token might be invalid/expired
            if(response.status === 401) {
                localStorage.removeItem('adminToken');
                window.location.href = 'admin-login.html';
            } else {
                Swal.fire('خطأ', result.message, 'error');
            }
        }
    } catch (error) {
        Swal.fire('خطأ!', 'فشل التحميل', 'error');
    }
}

// Render Table Function
function renderTable(students) {
    const tbody = document.getElementById('studentsTableBody');
    tbody.innerHTML = '';

    if(students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">لا توجد تسجيلات حتى الآن</td></tr>';
        return;
    }

    students.forEach(s => {
        const tr = document.createElement('tr');
        
        let statusBadge = '';
        if(s.status === 'pending') statusBadge = '<span class="status-badge status-pending">قيد الانتظار</span>';
        else if(s.status === 'accepted') statusBadge = '<span class="status-badge status-accepted">مقبول</span>';
        else if(s.status === 'rejected') statusBadge = '<span class="status-badge status-rejected">مرفوض</span>';

        tr.innerHTML = `
            <td>#${s.id}</td>
            <td>${s.first_name} ${s.last_name}</td>
            <td><span style="font-weight: 600; color: #1e293b;">${s.branch || 'غير محدد'}</span></td>
            <td>${s.educational_level} / ${s.stream}</td>
            <td>${s.transfer_average || '-'}</td>
            <td>${s.selected_subjects || '-'}</td>
            <td>${s.personal_phone}</td>
            <td>${statusBadge}</td>
            <td>
                <button class="action-btn" style="background-color: #3b82f6; margin-bottom: 5px;" onclick="viewStudentDetails(${s.id})"><i class="fa-solid fa-eye"></i> التفاصيل</button><br>
                <button class="action-btn btn-accept" onclick="updateStatus(${s.id}, 'accepted')" ${s.status === 'accepted' ? 'disabled' : ''}><i class="fa-solid fa-check"></i> قبول</button>
                <button class="action-btn btn-reject" onclick="updateStatus(${s.id}, 'rejected')" ${s.status === 'rejected' ? 'disabled' : ''}><i class="fa-solid fa-xmark"></i> رفض</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// 3. Update Status (Accept/Reject)
window.updateStatus = async function(studentId, newStatus) {
    const token = localStorage.getItem('adminToken');
    try {
        const textStr = newStatus === 'accepted' ? 'قبول' : 'رفض';
        const confirm = await Swal.fire({
            title: `تأكيد الـ${textStr}؟`,
            text: `هل أنت متأكد أنك تريد ${textStr} هذا الطالب؟`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'نعم',
            cancelButtonText: 'إلغاء'
        });

        if (!confirm.isConfirmed) return;

        const response = await fetch(`/api/admin/students/${studentId}/status`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        const result = await response.json();

        if (response.ok && result.success) {
            Swal.fire({
                title: 'نجاح',
                text: 'تم تحديث الحالة',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false
            });
            loadStudents(); // reload row
        } else {
            Swal.fire('خطأ!', result.message, 'error');
        }
    } catch (error) {
        Swal.fire('خطأ!', 'فشل الاتصال', 'error');
    }
}

window.viewStudentDetails = function(studentId) {
    const student = window.adminStudentsList.find(s => s.id === studentId);
    if (!student) return;

    let statusText = '';
    if(student.status === 'pending') statusText = 'قيد الانتظار';
    else if(student.status === 'accepted') statusText = 'مقبول';
    else if(student.status === 'rejected') statusText = 'مرفوض';

    Swal.fire({
        title: 'تفاصيل التسجيل',
        html: `
            <div style="text-align: right; line-height: 1.8; max-height: 60vh; overflow-y: auto; padding-right: 15px;">
                <h4 style="color: var(--primary-color); border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px;">معلومات الطالب</h4>
                <strong>اللقب:</strong> ${student.last_name || '-'}<br>
                <strong>الاسم:</strong> ${student.first_name || '-'}<br>
                <strong>تاريخ ومكان الميلاد:</strong> ${student.dob_place || '-'}<br>
                <strong>العنوان:</strong> ${student.residence_address || '-'}<br>
                <br>
                <h4 style="color: var(--primary-color); border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px;">المعلومات الدراسية</h4>
                <strong>الفرع المطلوب:</strong> ${student.branch || '-'}<br>
                <strong>المستوى:</strong> ${student.educational_level || '-'}<br>
                <strong>الشعبة:</strong> ${student.stream || '-'}<br>
                <strong>معدل الانتقال أو البكالوريا:</strong> ${student.transfer_average || '-'}<br>
                <strong>المؤسسة الأصلية:</strong> ${student.previous_institution || '-'}<br>
                <strong>المواد المختارة:</strong> ${student.selected_subjects || '-'}<br>
                <br>
                <h4 style="color: var(--primary-color); border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px;">معلومات العائلة والاتصال</h4>
                <strong>اسم الأب ولقبه:</strong> ${student.father_name || '-'}<br>
                <strong>مهنة الأب:</strong> ${student.father_profession || '-'}<br>
                <strong>مهنة الأم:</strong> ${student.mother_profession || '-'}<br>
                <strong>رقم هاتف الولي:</strong> ${student.guardian_phone || '-'}<br>
                <strong>رقم الهاتف الشخصي:</strong> ${student.personal_phone || '-'}<br>
                <strong>الإخوة المتمدرسين بالمؤسسة:</strong> ${student.siblings_studying || '-'}<br>
                <br>
                <h4 style="color: var(--primary-color); border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px;">حالة الطلب</h4>
                <strong>الحالة:</strong> ${statusText}<br>
                <strong>تاريخ التسجيل:</strong> ${new Date(student.created_at).toLocaleString()}<br>
            </div>
        `,
        confirmButtonText: 'إغلاق',
        width: '600px'
    });
};

// 4. Logout
const logoutBtn = document.getElementById('logoutBtn');
if(logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('adminToken');
        window.location.href = 'admin-login.html';
    });
}

// --- Tab Switching Logic ---
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        tabContents.forEach(content => {
            content.style.display = content.id === targetId ? 'block' : 'none';
        });

        if (targetId === 'teachers-tab') {
            loadTeachers();
        } else if (targetId === 'students-tab') {
            loadStudents();
        }
    });
});

// --- Teachers Management Functions ---

async function loadTeachers() {
    const tbody = document.getElementById('teachersTableBody');
    if(!tbody) return;
    
    try {
        const response = await fetch('/api/teachers');
        const result = await response.json();

        if (response.ok && result.success) {
            window.adminTeachersList = result.teachers;
            renderTeachersTable(result.teachers);
        } else {
            Swal.fire('خطأ', result.message, 'error');
        }
    } catch (error) {
        Swal.fire('خطأ!', 'فشل تحميل الأساتذة', 'error');
    }
}

function renderTeachersTable(teachers) {
    const tbody = document.getElementById('teachersTableBody');
    tbody.innerHTML = '';

    if (teachers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem;">لا يوجد أساتذة مضافين حالياً</td></tr>';
        return;
    }

    teachers.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${t.name}</strong></td>
            <td>${t.subject}</td>
            <td><span style="font-weight:600; color:var(--primary-color)">${t.branch}</span></td>
            <td style="font-size: 0.9rem; color: #64748b; white-space: pre-line;">${t.sessions || '-'}</td>
            <td>
                <button class="action-btn" style="background-color: #3b82f6;" onclick="editTeacher(${t.id})"><i class="fa-solid fa-pen-to-square"></i> تعديل</button>
                <button class="action-btn btn-reject" onclick="deleteTeacher(${t.id})"><i class="fa-solid fa-trash"></i> حذف</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.showAddTeacherModal = async function() {
    const { value: formValues } = await Swal.fire({
        title: 'إضافة أستاذ جديد',
        html:
            '<div style="text-align:right;">' +
            '<label>اسم الأستاذ:</label>' +
            '<input id="swal-name" class="swal2-input" placeholder="مثال: أستاذ علي">' +
            '<label>المادة:</label>' +
            '<input id="swal-subject" class="swal2-input" placeholder="مثال: رياضيات">' +
            '<label>الفرع:</label>' +
            '<select id="swal-branch" class="swal2-input">' +
            '  <option value="بئر توتة">بئر توتة</option>' +
            '  <option value="خرايسية">خرايسية</option>' +
            '  <option value="الفرعين معا">الفرعين معا</option>' +
            '</select>' +
            '<label>الحصص والمواعيد:</label>' +
            '<textarea id="swal-sessions" class="swal2-textarea" placeholder="مثال:\nالأحد: 10:00 - 12:00\nالثلاثاء: 14:00 - 16:00"></textarea>' +
            '</div>',
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'إضافة الأستاذ',
        cancelButtonText: 'إلغاء',
        preConfirm: () => {
            const name = document.getElementById('swal-name').value;
            const subject = document.getElementById('swal-subject').value;
            const branch = document.getElementById('swal-branch').value;
            const sessions = document.getElementById('swal-sessions').value;
            if (!name || !subject) {
                Swal.showValidationMessage('يرجى ملء الاسم والمادة');
            }
            return { name, subject, branch, sessions };
        }
    });

    if (formValues) {
        addTeacher(formValues);
    }
}

async function addTeacher(data) {
    const token = localStorage.getItem('adminToken');
    try {
        const response = await fetch('/api/admin/teachers', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        const result = await response.json();

        if (response.ok && result.success) {
            Swal.fire({
                icon: 'success',
                title: 'تمت الإضافة',
                text: 'تم إضافة الأستاذ بنجاح',
                timer: 1500
            });
            loadTeachers();
        } else {
            Swal.fire('خطأ', result.message, 'error');
        }
    } catch (error) {
        Swal.fire('خطأ!', 'فشل الاتصال بالخادم', 'error');
    }
}

window.editTeacher = async function(id) {
    const teacher = window.adminTeachersList.find(t => t.id === id);
    if (!teacher) return;

    const escapeQuotes = (str) => (str || '').replace(/"/g, '&quot;');

    const { value: formValues } = await Swal.fire({
        title: 'تعديل بيانات الأستاذ',
        html:
            '<div style="text-align:right;">' +
            '<label>اسم الأستاذ:</label>' +
            '<input id="swal-edit-name" class="swal2-input" value="' + escapeQuotes(teacher.name) + '">' +
            '<label>المادة:</label>' +
            '<input id="swal-edit-subject" class="swal2-input" value="' + escapeQuotes(teacher.subject) + '">' +
            '<label>الفرع:</label>' +
            '<select id="swal-edit-branch" class="swal2-input">' +
            '  <option value="بئر توتة"' + (teacher.branch === 'بئر توتة' ? ' selected' : '') + '>بئر توتة</option>' +
            '  <option value="خرايسية"' + (teacher.branch === 'خرايسية' ? ' selected' : '') + '>خرايسية</option>' +
            '  <option value="الفرعين معا"' + (teacher.branch === 'الفرعين معا' ? ' selected' : '') + '>الفرعين معا</option>' +
            '</select>' +
            '<label>الحصص والمواعيد:</label>' +
            '<textarea id="swal-edit-sessions" class="swal2-textarea">' + escapeQuotes(teacher.sessions) + '</textarea>' +
            '</div>',
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'حفظ التعديلات',
        cancelButtonText: 'إلغاء',
        preConfirm: () => {
            const name = document.getElementById('swal-edit-name').value;
            const subject = document.getElementById('swal-edit-subject').value;
            const branch = document.getElementById('swal-edit-branch').value;
            const sessions = document.getElementById('swal-edit-sessions').value;
            if (!name || !subject) {
                Swal.showValidationMessage('يرجى ملء الاسم والمادة');
            }
            return { name, subject, branch, sessions };
        }
    });

    if (formValues) {
        const token = localStorage.getItem('adminToken');
        try {
            const response = await fetch(`/api/admin/teachers/${id}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formValues)
            });
            const result = await response.json();

            if (response.ok && result.success) {
                Swal.fire({ icon: 'success', title: 'تم التعديل', text: 'تم تحديث بيانات الأستاذ بنجاح', timer: 1500 });
                loadTeachers();
            } else {
                Swal.fire('خطأ', result.message, 'error');
            }
        } catch (error) {
            Swal.fire('خطأ!', 'فشل الاتصال بالخادم', 'error');
        }
    }
}

window.deleteTeacher = async function(id) {
    const confirm = await Swal.fire({
        title: 'تأكيد الحذف؟',
        text: "لا يمكن التراجع عن هذه الخطوة!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'نعم، احذف',
        cancelButtonText: 'إلغاء'
    });

    if (!confirm.isConfirmed) return;

    const token = localStorage.getItem('adminToken');
    try {
        const response = await fetch(`/api/admin/teachers/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();

        if (response.ok && result.success) {
            Swal.fire('تم!', 'تم حذف الأستاذ من القائمة', 'success');
            loadTeachers();
        } else {
            Swal.fire('خطأ', result.message, 'error');
        }
    } catch (error) {
        Swal.fire('خطأ!', 'فشل الاتصال', 'error');
    }
}

// --- Export Functions ---

window.exportStudentsToCSV = async function() {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    
    try {
        const response = await fetch('/api/admin/students', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();

        if (response.ok && result.success) {
            const students = result.students;
            if(students.length === 0) {
                Swal.fire('تنبيه', 'لا يوجد بيانات لتصديرها', 'info');
                return;
            }

            // Define CSV Headers (Arabic labels)
            const headers = [
                "ID", "اللقب", "الاسم", "تاريخ ومكان الميلاد", "العنوان", "الفرع", "المستوى", "الشعبة", "معدل الانتقال أو البكالوريا", "المؤسسة الأصلية", "المواد", "اسم الأب", "مهنة الأب", "مهنة الأم", "الهاتف الشخصي", "هاتف الولي", "الحالة", "التاريخ"
            ];
            
            // Build Rows (CSV format)
            const csvRows = [headers.join(',')];
            students.forEach(s => {
                const row = [
                    s.id,
                    `"${s.last_name || '-'}"`,
                    `"${s.first_name || '-'}"`,
                    `"${s.dob_place || '-'}"`,
                    `"${(s.residence_address || '').replace(/"/g, '""')}"`,
                    `"${s.branch || '-'}"`,
                    `"${s.educational_level || '-'}"`,
                    `"${s.stream || '-'}"`,
                    s.transfer_average || '-',
                    `"${s.previous_institution || '-'}"`,
                    `"${(s.selected_subjects || '').replace(/"/g, '""')}"`,
                    `"${s.father_name || '-'}"`,
                    `"${s.father_profession || '-'}"`,
                    `"${s.mother_profession || '-'}"`,
                    `' ${s.personal_phone || '-'}`, // Space + ' to prevent Excel number formatting
                    `' ${s.guardian_phone || '-'}`,
                    s.status,
                    new Date(s.created_at).toLocaleDateString()
                ];
                csvRows.push(row.join(','));
            });

            // Create Blob and Download (with BOM for Excel UTF-8)
            const csvContent = "\uFEFF" + csvRows.join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `inscriptions_ecole_${new Date().toLocaleDateString('fr-CA')}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            Swal.fire({
                icon: 'success',
                title: 'تم التصدير',
                text: 'تم تحميل ملف Excel (CSV) بنجاح',
                timer: 2000
            });
        }
    } catch (error) {
        console.error('Export Error:', error);
        Swal.fire('خطأ!', 'فشل تصدير البيانات', 'error');
    }
}
