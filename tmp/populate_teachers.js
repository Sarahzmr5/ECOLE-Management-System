const db = require('../db');

const teachersData = [
    {
        name: 'أ. عادل شنوف',
        subject: 'الرياضيات',
        branch: 'بئر توتة',
        sessions: 'السنة الثالثة متوسط (BEM 2026):\nالسبت: 14:00 - 15:30'
    },
    {
        name: 'أ. هند كروم',
        subject: 'العلوم الطبيعية',
        branch: 'بئر توتة',
        sessions: 'السنة الأولى متوسط: السبت 09:30 - 11:00\nالسنة الثانية متوسط: السبت 08:00 - 09:30\nالسنة الثالثة متوسط: السبت 11:00 - 12:30'
    },
    {
        name: 'أ. عصام عداد',
        subject: 'المحاسبة',
        branch: 'بئر توتة',
        sessions: 'السنة الثانية ثانوي: السبت 12:00 - 13:30\nالسنة الثالثة ثانوي (BAC): السبت 13:30 - 15:00\nالسنة الثالثة ثانوي (BAC): السبت 15:00 - 16:30'
    },
    {
        name: 'أ. بدر الدين بستان',
        subject: 'الرياضيات',
        branch: 'بئر توتة',
        sessions: 'السنة الأولى متوسط: السبت 08:00 - 09:30\nالسنة الثانية متوسط: السبت 09:30 - 11:00'
    },
    {
        name: 'أ. الطيب كموش',
        subject: 'العلوم الطبيعية',
        branch: 'بئر توتة',
        sessions: 'السنة الرابعة متوسط (BEM):\nالسبت: 08:00 - 09:30\nالسبت: 09:30 - 11:00'
    }
];

async function populate() {
    try {
        console.log('Connexion à la base de données...');
        for (const t of teachersData) {
            await db.query(
                'INSERT INTO teachers (name, subject, sessions, branch) VALUES (?, ?, ?, ?)',
                [t.name, t.subject, t.sessions, t.branch]
            );
            console.log(`Ajouté : ${t.name}`);
        }
        console.log('Données insérées avec succès !');
        process.exit(0);
    } catch (err) {
        console.error('Erreur lors de l\'insertion :', err);
        process.exit(1);
    }
}

populate();
