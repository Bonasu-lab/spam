import { RandomForestClassifier } from 'ml-random-forest';
import { CallerRecord } from './generateData';

export class SpamDetectorML {
  private classifier: RandomForestClassifier;

  constructor() {
    this.classifier = new RandomForestClassifier({
      nEstimators: 50,
      seed: 42
    });
  }

  public train(records: CallerRecord[]): void {
    const X = records.map(r => [r.callsPerDay, r.avgDurationSec, r.spamReports]);
    const y = records.map(r => r.isSpam);
    this.classifier.train(X, y);
  }

  public predict(callsPerDay: number, avgDurationSec: number, spamReports: number): number {
    const prediction = this.classifier.predict([[callsPerDay, avgDurationSec, spamReports]]);
    return prediction[0];
  }
}
