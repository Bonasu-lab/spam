import express, { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { CallerRecord } from './generateData';
import { SpamDetectorML } from './mlModel';

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const dataPath = path.join(__dirname, '../data/number_dataset.json');
let dataset: CallerRecord[] = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

const mlModel = new SpamDetectorML();
mlModel.train(dataset);
console.log('🤖 Random Forest ML Model Trained Successfully!');

// 1. హెడర్ కోసం Spam & Safe కౌంట్ ఇచ్చే API
app.get('/api/stats', (req: Request, res: Response) => {
  const spamCount = dataset.filter(r => r.isSpam === 1).length;
  const safeCount = dataset.filter(r => r.isSpam === 0).length;
  res.json({
    total: dataset.length,
    spamCount,
    safeCount
  });
});

// 2. నంబర్ చెక్ చేసే API
app.post('/api/check-number', (req: Request, res: Response) => {
  const { phoneNumber } = req.body;
  const record = dataset.find(r => r.phoneNumber === phoneNumber.trim());

  if (record) {
    const isSpam = mlModel.predict(record.callsPerDay, record.avgDurationSec, record.spamReports);
    return res.json({
      found: true,
      isSpam: isSpam === 1,
      details: record
    });
  }

  const isTelemarketing = phoneNumber.startsWith('140') || phoneNumber.startsWith('160');
  return res.json({
    found: false,
    isSpam: isTelemarketing,
    message: isTelemarketing
      ? '40/160 telemarketing series number — High probability of Spam'
      : 'This number is not in the database (New / Safe Number)'
  });
});

// 3. యూజర్ Spam అని రిపోర్ట్ చేసే API
app.post('/api/report-spam', (req: Request, res: Response) => {
  const { phoneNumber } = req.body;
  let record = dataset.find(r => r.phoneNumber === phoneNumber.trim());

  if (record) {
    record.spamReports += 1;
    record.callsPerDay += 10;
    record.isSpam = 1;
  } else {
    record = {
      phoneNumber: phoneNumber.trim(),
      callsPerDay: 50,
      avgDurationSec: 10,
      spamReports: 5,
      isSpam: 1
    };
    dataset.push(record);
  }

  fs.writeFileSync(dataPath, JSON.stringify(dataset, null, 2));
  mlModel.train(dataset);
  res.json({ success: true, message: `${phoneNumber} This number has been reported as Spam!!` });
});

app.listen(3000, () => {
  console.log('🚀 Server running at http://localhost:3000');
});
