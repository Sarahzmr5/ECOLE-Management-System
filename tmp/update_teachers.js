const db = require('../db');

async function update() {
    const names = ['أ. عادل شنوف', 'أ. هند كروم', 'أ. بدر الدين بستان', 'أ. الطيب كموش'];
    try {
        await db.query(`UPDATE teachers SET branch = 'الفرعين معا' WHERE name IN (?)`, [names]);
        console.log('Updated to both branches');
    } catch(err) {
        console.error(err);
    }
    process.exit(0);
}
update();
