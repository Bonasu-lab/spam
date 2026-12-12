// 0 నుండి మొదలయ్యే లైవ్ సెషన్ కౌంటర్లు
let totalChecked = 0;
let spamDetectedCount = 0;
let safeDetectedCount = 0;
const checkedHistory = new Set(); // ఒకే నంబర్ మళ్ళీ మళ్ళీ కౌంట్ అవ్వకుండా

function updateHeaderUI() {
  document.getElementById('totalCount').textContent = totalChecked;
  document.getElementById('spamCount').textContent = spamDetectedCount;
  document.getElementById('safeCount').textContent = safeDetectedCount;
}

function playAlertBeep(isSpam) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    if (isSpam) {
      [0, 0.22, 0.44].forEach(function(delay) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(900, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.16);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    }
  } catch (e) {}
}

function detectCarrier(num) {
  if (num.startsWith('140') || num.startsWith('160')) return 'TRAI Telemarketing Tower (Spam)';
  const p = num.substring(0, 2);
  if (['98', '99', '96', '97'].includes(p)) return 'Airtel India • 5G Tower';
  if (['91', '93', '88', '70', '63'].includes(p)) return 'Reliance Jio • True 5G';
  if (['90', '95', '81', '77'].includes(p)) return 'Vi (Vodafone Idea)';
  if (['94', '89', '83'].includes(p)) return 'BSNL Mobile • India';
  return 'Indian Telecom Network';
}

async function traceSignal(isFromReport = false) {
  const phoneNumber = document.getElementById('phoneInput').value.trim();
  if (!phoneNumber) return alert('please enter mobile number!');

  const carrier = detectCarrier(phoneNumber);
  const stage = document.getElementById('visualStage');
  const banner = document.getElementById('statusBanner');
  const icon = document.getElementById('statusIcon');
  const callerNum = document.getElementById('callerNum');
  const callerNet = document.getElementById('callerNet');
  const card = document.getElementById('metadataCard');
  const opTitle = document.getElementById('opTitle');
  const statRow = document.getElementById('statRow');

  try {
    const res = await fetch('/api/check-number', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber })
    });
    const data = await res.json();

    // కొత్త నంబర్ చెక్ చేసినప్పుడు 0 నుండి కౌంట్ పెంచడం
    if (!isFromReport && !checkedHistory.has(phoneNumber)) {
      checkedHistory.add(phoneNumber);
      totalChecked += 1;
      if (data.isSpam) {
        spamDetectedCount += 1;
      } else {
        safeDetectedCount += 1;
      }
      updateHeaderUI();
    }

    callerNum.textContent = phoneNumber;
    callerNet.textContent = carrier;
    card.style.display = 'block';
    opTitle.textContent = '📡 ' + carrier;

    if (data.isSpam) {
      stage.className = 'visual-stage mode-spam';
      banner.textContent = '🚨 SPAM CALL DETECTED';
      banner.style.background = '#dc2626';
      icon.textContent = '🚨';
      playAlertBeep(true);
    } else {
      stage.className = 'visual-stage mode-safe';
      banner.textContent = '✅ SAFE VERIFIED CALL';
      banner.style.background = '#16a34a';
      icon.textContent = '🛡️';
      playAlertBeep(false);
    }

    if (data.found) {
      statRow.innerHTML =
        '<div class="stat-row">' +
        '<div class="stat-cell"><small>Calls / Day</small><strong>' + data.details.callsPerDay + '</strong></div>' +
        '<div class="stat-cell"><small>Avg Time</small><strong>' + data.details.avgDurationSec + 's</strong></div>' +
        '<div class="stat-cell"><small>Reports</small><strong>' + data.details.spamReports + '</strong></div>' +
        '</div>';
    } else {
      statRow.innerHTML = '<p style="font-size:13px; color:#475569;">' + data.message + '</p>';
    }
  } catch (err) {
    alert('Unable to connect to the server.');
  }
}

async function reportSpam() {
  const phoneNumber = document.getElementById('phoneInput').value.trim();
  if (!phoneNumber) return alert('Please enter a number to report!');

  try {
    const res = await fetch('/api/report-spam', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber })
    });
    const data = await res.json();

    // రిపోర్ట్ చేసినప్పుడు కౌంట్ అప్‌డేట్ చేయడం
    if (!checkedHistory.has(phoneNumber)) {
      checkedHistory.add(phoneNumber);
      totalChecked += 1;
      spamDetectedCount += 1;
    } else {
      // ఒకవేళ ముందు Safe అని కౌంట్ అయ్యి ఉంటే, ఇప్పుడు Spam లోకి మార్చడం
      if (safeDetectedCount > 0) safeDetectedCount -= 1;
      spamDetectedCount += 1;
    }
    updateHeaderUI();

    alert(data.message);
    traceSignal(true);
  } catch (err) {
    alert('Server కనెక్ట్ కాలేదు!');
  }
}

document.getElementById('searchBtn').addEventListener('click', function() { traceSignal(false); });
document.getElementById('reportBtn').addEventListener('click', reportSpam);

// పేజీ ఓపెన్ అవ్వగానే 0, 0, 0 చూపించడం
updateHeaderUI();
