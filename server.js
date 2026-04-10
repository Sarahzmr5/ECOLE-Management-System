const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_admin_key_123';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/register', async (req, res) => {
    const {
        last_name, first_name, dob_place, address,
        educational_level, stream, transfer_average,
        previous_institution, father_name, father_profession,
        siblings_studying, mother_profession,
        personal_phone, guardian_phone, subjects, branch
    } = req.body;

    try {
        const [result] = await db.query(
            `INSERT INTO students 
            (last_name, first_name, dob_place, address, educational_level, stream, 
            transfer_average, previous_institution, father_name, father_profession, 
            siblings_studying, mother_profession, personal_phone, guardian_phone, branch) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                last_name, first_name, dob_place, address, educational_level, stream,
                transfer_average || null, previous_institution || null, father_name, father_profession || null,
                siblings_studying || 0, mother_profession || null, personal_phone, guardian_phone, branch
            ]
        );

        const studentId = result.insertId;

        // Inserting chosen subjects
        if (subjects && subjects.length > 0) {
            // Need to handle both string (single select) and array (multi select)
            const subjectsArray = Array.isArray(subjects) ? subjects : [subjects];
            const subjectValues = subjectsArray.map(subject => [studentId, subject]);
            await db.query(
                `INSERT INTO student_subjects (student_id, subject_name) VALUES ?`,
                [subjectValues]
            );
        }

        res.status(201).json({ success: true, message: 'Inscription réussie !' });
    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ success: false, message: 'Erreur lors de l\'inscription.' });
    }
});

// --- ADMIN ROUTES --- //

// 1. Admin Login
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && (password === 'admin123' || password === 'adin123')) {
        const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ success: true, token });
    } else {
        res.status(401).json({ success: false, message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }
});

// Middleware to verify Admin Token
const verifyAdmin = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'غير مصرح لك بالدخول' });
    
    try {
        jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: 'جلسة منتهية، يرجى تسجيل الدخول مجدداً' });
    }
};

// 2. Get all students
app.get('/api/admin/students', verifyAdmin, async (req, res) => {
    try {
        const [students] = await db.query(`
            SELECT s.*, 
                   GROUP_CONCAT(sub.subject_name SEPARATOR ', ') as selected_subjects 
            FROM students s 
            LEFT JOIN student_subjects sub ON s.id = sub.student_id 
            GROUP BY s.id 
            ORDER BY s.created_at DESC
        `);
        res.json({ success: true, students });
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({ success: false, message: 'خطأ في جلب البيانات' });
    }
});

// 3. Update student status (accept/reject)
app.put('/api/admin/students/:id/status', verifyAdmin, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body; // should be 'accepted' or 'rejected'
    
    if (!['accepted', 'rejected', 'pending'].includes(status)) {
        return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }

    try {
        await db.query('UPDATE students SET status = ? WHERE id = ?', [status, id]);
        res.json({ success: true, message: 'تم تحديث الحالة بنجاح' });
    } catch (error) {
        console.error('Error updating status:', error);
        res.status(500).json({ success: false, message: 'خطأ في تحديث الحالة' });
    }
});

// --- TEACHERS ROUTES --- //

// 4. Get all teachers (Public)
app.get('/api/teachers', async (req, res) => {
    try {
        const [teachers] = await db.query('SELECT * FROM teachers ORDER BY name ASC');
        res.json({ success: true, teachers });
    } catch (error) {
        console.error('Error fetching teachers:', error);
        res.status(500).json({ success: false, message: 'خطأ في جلب بيانات الأساتذة' });
    }
});

// 5. Add a teacher (Admin)
app.post('/api/admin/teachers', verifyAdmin, async (req, res) => {
    const { name, subject, sessions, branch } = req.body;
    
    if (!name || !subject || !branch) {
        return res.status(400).json({ success: false, message: 'يرجى ملء جميع الخانات الإجبارية' });
    }

    try {
        await db.query(
            'INSERT INTO teachers (name, subject, sessions, branch) VALUES (?, ?, ?, ?)',
            [name, subject, sessions, branch]
        );
        res.status(201).json({ success: true, message: 'تم إضافة الأستاذ بنجاح' });
    } catch (error) {
        console.error('Error adding teacher:', error);
        res.status(500).json({ success: false, message: 'خطأ في إضافة الأستاذ' });
    }
});

// 6. Delete a teacher (Admin)
app.delete('/api/admin/teachers/:id', verifyAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM teachers WHERE id = ?', [id]);
        res.json({ success: true, message: 'تم حذف الأستاذ بنجاح' });
    } catch (error) {
        console.error('Error deleting teacher:', error);
        res.status(500).json({ success: false, message: 'خطأ في حذف الأستاذ' });
    }
});

// 7. Update a teacher (Admin)
app.put('/api/admin/teachers/:id', verifyAdmin, async (req, res) => {
    const { id } = req.params;
    const { name, subject, sessions, branch } = req.body;
    
    if (!name || !subject || !branch) {
        return res.status(400).json({ success: false, message: 'يرجى ملء جميع الخانات الإجبارية' });
    }

    try {
        await db.query(
            'UPDATE teachers SET name = ?, subject = ?, sessions = ?, branch = ? WHERE id = ?',
            [name, subject, sessions, branch, id]
        );
        res.json({ success: true, message: 'تم تحديث الأستاذ بنجاح' });
    } catch (error) {
        console.error('Error updating teacher:', error);
        res.status(500).json({ success: false, message: 'خطأ في تحديث الأستاذ' });
    }
});

app.listen(PORT, () => {
    console.log(`Le serveur écoute sur http://localhost:${PORT}`);
});
