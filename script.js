let workSeconds = parseInt(localStorage.getItem('workSeconds')) || 0;
let rewardSeconds = parseInt(localStorage.getItem('rewardSeconds')) || 0;
let earnedSeconds = parseInt(localStorage.getItem('earnedSeconds')) || 0;

let workTimer = null;
let uiUpdateTimer = null;
let rewardTimer = null;
let workRunning = false;
let rewardRunning = false;

let workFraction = 0;

const COST_PER_SECOND = 1 / 3600; // $1 per 3600 seconds earned

// Load session logs from localStorage or initialize empty array
let sessionLogs = JSON.parse(localStorage.getItem('sessionLogs')) || [];

// Save session logs to localStorage
function saveLogs() {
  localStorage.setItem('sessionLogs', JSON.stringify(sessionLogs));
}

// Add log entry with timestamp
function addLogEntry(text) {
  const timestamp = new Date().toLocaleString();
  sessionLogs.unshift(`[${timestamp}] ${text}`);
  if (sessionLogs.length > 100) sessionLogs.pop(); // limit log length
  saveLogs();
  renderLogs();
}

// Render logs to the log container
function renderLogs() {
  const container = document.getElementById('logContainer');
  container.innerText = sessionLogs.join("\n");
}

function formatTime(totalSec) {
  let hrs = Math.floor(totalSec / 3600);
  let mins = Math.floor((totalSec % 3600) / 60);
  let secs = totalSec % 60;
  return `${hrs}:${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`;
}

function formatMMSS(totalSec) {
  let mins = Math.floor(totalSec / 60);
  let secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2,'0')}`;
}

function updateUI() {
  document.getElementById('workTimeDisplay').innerText = formatTime(workSeconds);
  document.getElementById('rewardTimeLeft').innerText = formatMMSS(rewardSeconds);

  let totalWorkSeconds = workSeconds + workFraction;
  let earnedMinutesExact = totalWorkSeconds / 300;
  earnedSeconds = Math.floor(earnedMinutesExact * 60);

  document.getElementById('earnedMinutes').innerText = earnedMinutesExact.toFixed(2);
  document.getElementById('earnedHours').innerText = earnedMinutesExact.toFixed(2);
  document.getElementById('ebayDollars').innerText = earnedMinutesExact.toFixed(2);
  document.getElementById('snackCount').innerText = Math.floor(earnedMinutesExact / 2);

  localStorage.setItem('workSeconds', workSeconds);
  localStorage.setItem('rewardSeconds', rewardSeconds);
  localStorage.setItem('earnedSeconds', earnedSeconds);

  updateSpendSlider();
}

function toggleWorkTimer() {
  if (workRunning) {
    clearInterval(workTimer);
    clearInterval(uiUpdateTimer);
    workRunning = false;
    document.getElementById('workBtn').innerText = "Start Work";

    // Log session on pause if time > 0
    if (workSeconds > 0) {
      addLogEntry(`Work session ended: ${formatTime(workSeconds)}`);
      // Add earned reward time to total rewards
      let earnedThisSession = Math.floor(workSeconds / 300) * 60;
      rewardSeconds += earnedThisSession;
      earnedSeconds += earnedThisSession;
      // Reset work timer for next session
      workSeconds = 0;
      workFraction = 0;
      updateUI();
    }

  } else {
    workTimer = setInterval(() => {
      workSeconds++;
      workFraction = 0;
    }, 1000);

    uiUpdateTimer = setInterval(() => {
      workFraction += 0.1;
      if (workFraction > 1) workFraction = 1;
      updateUI();
    }, 100);

    workRunning = true;
    document.getElementById('workBtn').innerText = "Pause Work";
  }
}

function toggleRewardTimer() {
  if (rewardRunning) {
    clearInterval(rewardTimer);
    rewardRunning = false;
    document.getElementById('rewardBtn').innerText = "Start Reward";
  } else {
    if (rewardSeconds <= 0) {
      alert("No reward time available. Earn some work time first!");
      return;
    }
    rewardTimer = setInterval(() => {
      if (rewardSeconds > 0) {
        rewardSeconds--;
        updateUI();
      } else {
        clearInterval(rewardTimer);
        rewardRunning = false;
        document.getElementById('rewardBtn').innerText = "Start Reward";
      }
    }, 1000);
    rewardRunning = true;
    document.getElementById('rewardBtn').innerText = "Pause Reward";
  }
}

function updateSpendSlider() {
  const slider = document.getElementById('spendSlider');
  const spendDisplay = document.getElementById('spendSecondsDisplay');
  const spendCost = document.getElementById('spendCost');

  slider.max = rewardSeconds;
  if (parseInt(slider.value) > slider.max) slider.value = slider.max;

  spendDisplay.innerText = slider.value;
  spendCost.innerText = (slider.value * COST_PER_SECOND).toFixed(2);
}

document.getElementById('spendSlider').addEventListener('input', updateSpendSlider);

function spendReward() {
  const slider = document.getElementById('spendSlider');
  let toSpend = parseInt(slider.value);
  if (toSpend <= 0) {
    alert("Select a positive amount of time to spend.");
    return;
  }
  if (toSpend > rewardSeconds) {
    alert("Cannot spend more time than available.");
    return;
  }
  rewardSeconds -= toSpend;
  earnedSeconds -= toSpend;
  addLogEntry(`Spent ${toSpend} seconds of reward time ($${(toSpend * COST_PER_SECOND).toFixed(2)})`);
  workSeconds = Math.floor(earnedSeconds / 60) * 300;
  updateUI();
  updateSpendSlider();
}

window.onload = () => {
  renderLogs();
  updateUI();
};
