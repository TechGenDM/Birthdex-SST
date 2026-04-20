// HOW TO RUN:
// 1. Download serviceAccountKey.json from Firebase Console > Project Settings > Service Accounts
// 2. Place serviceAccountKey.json in project ROOT folder
// 3. Run: npm run upload
// 4. Run this script ONLY ONCE
// NOTE: File is .cjs because the project uses "type":"module" — this keeps require() working.

const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

// ── Firebase Admin Init ────────────────────────────────────────────────────────
const serviceAccount = require("../../serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// ── Load data.json ─────────────────────────────────────────────────────────────
const dataPath = path.resolve(__dirname, "../../data.json");
const students = JSON.parse(fs.readFileSync(dataPath, "utf-8"));

console.log(`\n📂 Loaded ${students.length} students from data.json`);

// ── Batch Upload ───────────────────────────────────────────────────────────────
const BATCH_LIMIT = 499; // Firestore allows max 500 ops per batch

async function uploadAll() {
  let totalUploaded = 0;
  let batchNumber = 1;

  for (let i = 0; i < students.length; i += BATCH_LIMIT) {
    const chunk = students.slice(i, i + BATCH_LIMIT);
    const batch = db.batch();

    console.log(`\n⏳ Uploading batch ${batchNumber} (${chunk.length} documents)...`);

    for (const student of chunk) {
      const docRef = db.collection("students").doc(); // auto-generated ID

      const [, monthStr, dayStr] = student.dob.split("-");

      batch.set(docRef, {
        name: student.name,
        dob: student.dob,                       // "YYYY-MM-DD" string
        year: student.year,                     // "1st Year" etc.
        rollNo: student.rollNo,
        dobDay: parseInt(dayStr, 10),           // e.g. 23
        dobMonth: parseInt(monthStr, 10),       // e.g. 1 (January)
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();
    totalUploaded += chunk.length;
    console.log(`✅ Batch ${batchNumber} committed — ${totalUploaded} students uploaded so far.`);
    batchNumber++;
  }

  console.log(`\n🎉 Done! Total uploaded: ${totalUploaded} students.\n`);
  process.exit(0);
}

uploadAll().catch((err) => {
  console.error("❌ Upload failed:", err);
  process.exit(1);
});
