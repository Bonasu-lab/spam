import * as fs from 'fs';
import * as path from 'path';

export interface CallerRecord {
  phoneNumber: string;
  callsPerDay: number;
  avgDurationSec: number;
  spamReports: number;
  isSpam: number; // 1 = Spam, 0 = Safe
}

const dataset: CallerRecord[] = [];

// 250 Spam నంబర్లు జనరేట్ చేయడం (140 / 160 సిరీస్ & హై కాల్ ఫ్రీక్వెన్సీ)
for (let i = 0; i < 250; i++) {
  const prefix = Math.random() > 0.5 ? '140' : '160';
  const randomDigits = Math.floor(1000000 + Math.random() * 9000000);
  dataset.push({
    phoneNumber: `${prefix}${randomDigits}`,
    callsPerDay: Math.floor(100 + Math.random() * 350),
    avgDurationSec: Math.floor(3 + Math.random() * 12),
    spamReports: Math.floor(20 + Math.random() * 100),
    isSpam: 1
  });
}

// 250 Safe నంబర్లు జనరేట్ చేయడం (9, 8, 7, 6 సిరీస్)
const safePrefixes = ['98', '91', '88', '77', '63'];
for (let i = 0; i < 250; i++) {
  const prefix = safePrefixes[Math.floor(Math.random() * safePrefixes.length)];
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
  dataset.push({
    phoneNumber: `${prefix}${randomDigits}`,
    callsPerDay: Math.floor(1 + Math.random() * 15),
    avgDurationSec: Math.floor(60 + Math.random() * 300),
    spamReports: Math.floor(0 + Math.random() * 2),
    isSpam: 0
  });
}

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

fs.writeFileSync(path.join(dataDir, 'number_dataset.json'), JSON.stringify(dataset, null, 2));
console.log('✅ 500 Caller records generated in data/number_dataset.json!');
