const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'js', 'admin.js');
const exportFunction = `
// --- Export Functions ---

window.exportStudentsToCSV = async function() {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    
    try {
        const response = await fetch('/api/admin/students', {
            headers: { 'Authorization': \`Bearer \${token}\` }
        });
        const result = await response.json();

        if (response.ok && result.success) {
            const students = result.students;
            if(students.length === 0) {
                Swal.fire('تنبيه', 'لا يوجد بيانات لتصديرها', 'info');
                return;
            }

            // Define CSV Headers (Arabic labels)
            const headers = ["ID", "اللقب", "الاسم", "الفرع", "المستوى", "المعدل", "المواد", "الهاتف", "الحالة", "التاريخ"];
            
            // Build Rows (CSV format)
            const csvRows = [headers.join(',')];
            students.forEach(s => {
                const row = [
                    s.id,
                    \`"\${s.last_name}"\`,
                    \`"\${s.first_name}"\`,
                    \`"\${s.branch}"\`,
                    \`"\${s.educational_level} / \${s.stream}"\`,
                    s.transfer_average || '-',
                    \`"\${s.selected_subjects || '-'}"\`,
                    \`' \${s.personal_phone}\`, // Space + ' to prevent Excel number formatting
                    s.status,
                    new Date(s.created_at).toLocaleDateString()
                ];
                csvRows.push(row.join(','));
            });

            // Create Blob and Download (with BOM for Excel UTF-8)
            const csvContent = "\\uFEFF" + csvRows.join('\\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", \`inscriptions_ecole_\${new Date().toLocaleDateString('fr-CA')}.csv\`);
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
`;

fs.appendFileSync(filePath, exportFunction);
console.log('Function appended successfully.');
