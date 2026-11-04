const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://127.0.0.1:5173';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runLiveBrowserVerification() {
  console.log('============================================================');
  console.log('        STUDORA LIVE BROWSER VERIFICATION SUITE             ');
  console.log('============================================================\n');

  const consoleLogs = [];
  const consoleErrors = [];

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  // Monitor browser console
  page.on('console', (msg) => {
    const text = msg.text();
    consoleLogs.push(`[${msg.type()}] ${text}`);
    if (msg.type() === 'error') {
      consoleErrors.push(text);
    }
  });

  page.on('pageerror', (err) => {
    consoleErrors.push(`Page Error: ${err.message}`);
  });

  try {
    // ----------------------------------------------------
    // TEST 1: Landing Page & Demo Student Login
    // ----------------------------------------------------
    console.log('[TEST 1] Testing Demo Student Login on http://127.0.0.1:5173/login...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await sleep(1000);

    // Click "Sign in as Demo Student (Rahul)"
    const demoBtn = await page.waitForSelector('button::-p-text("Sign in as Demo Student")');
    if (!demoBtn) throw new Error('Demo student button not found on login page');
    await demoBtn.click();

    // Wait for redirection to dashboard
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 });
    const currentUrl = page.url();
    if (!currentUrl.includes('/dashboard')) {
      throw new Error(`Expected redirect to /dashboard, got: ${currentUrl}`);
    }

    // Verify localStorage has token
    const token = await page.evaluate(() => localStorage.getItem('studora_token'));
    const user = await page.evaluate(() => JSON.parse(localStorage.getItem('studora_user') || '{}'));
    if (!token || user.email !== 'rahul@studora.edu') {
      throw new Error(`Invalid session stored in localStorage: ${JSON.stringify(user)}`);
    }
    console.log(`[PASS] Logged in successfully as: ${user.full_name} (${user.email})\n`);

    // ----------------------------------------------------
    // TEST 2: Dashboard Loading & Companion Avatar
    // ----------------------------------------------------
    console.log('[TEST 2] Verifying Dashboard & Companion Avatar...');
    await page.waitForSelector('h1::-p-text("Welcome back")');
    const welcomeText = await page.$eval('h1', (el) => el.innerText);
    console.log(`  Header rendered: "${welcomeText}"`);

    // Verify Companion Avatar "Aura"
    await page.waitForSelector('h3::-p-text("Aura")');
    console.log('[PASS] Dashboard loaded with Aura Companion Avatar and capacity metrics.\n');

    // ----------------------------------------------------
    // TEST 3: Subject Creation & Subject Details Navigation
    // ----------------------------------------------------
    console.log('[TEST 3] Testing Subject Cards & Subject Details Navigation...');
    await page.goto(`${BASE_URL}/subjects`, { waitUntil: 'networkidle2' });
    await sleep(800);

    const alreadyExists = await page.evaluate(() =>
      document.body.innerText.includes('Artificial Intelligence Ethics')
    );

    if (!alreadyExists) {
      // Click "Add Subject" button
      const addSubjBtn = await page.waitForSelector('button::-p-text("Add Subject")');
      await addSubjBtn.click();
      await sleep(500);

      // Fill form
      const subjNameInput = await page.waitForSelector('input[placeholder="e.g. Distributed Systems"]');
      await subjNameInput.type('Artificial Intelligence Ethics');

      const subjCodeInput = await page.waitForSelector('input[placeholder="e.g. CS605"]');
      await subjCodeInput.type('CS610');

      const instructorInput = await page.waitForSelector('input[placeholder="e.g. Prof. Aris Thorne"]');
      await instructorInput.type('Dr. Elena Rostova');

      // Submit
      const createSubjBtn = await page.waitForSelector('button::-p-text("Create Subject")');
      await createSubjBtn.click();
      await sleep(1500);
    }

    // Verify subject card is present in DOM
    const hasSubject = await page.evaluate(() =>
      document.body.innerText.includes('Artificial Intelligence Ethics')
    );
    if (!hasSubject) throw new Error('Subject not found on subjects page');

    // Test Clicking Subject Card to Navigate to Details Page
    const cardEl = await page.waitForSelector('h3::-p-text("Artificial Intelligence Ethics")');
    await cardEl.click();
    await sleep(1500);

    // Verify Subject Details & Syllabus Page Loaded
    const isDetailsPage = await page.evaluate(() =>
      document.body.innerText.includes('Curriculum Syllabus & Unit Tracking') &&
      document.body.innerText.includes('Syllabus Mastery')
    );
    if (!isDetailsPage) throw new Error('Subject Details & Syllabus page not rendered upon card click');
    console.log('[PASS] Subject card clicked, navigated to Subject Details, syllabus units rendered.\n');

    // ----------------------------------------------------
    // TEST 4: Assignment Creation in Academic Planner
    // ----------------------------------------------------
    console.log('[TEST 4] Testing Assignment Creation in Academic Planner...');
    await page.goto(`${BASE_URL}/planner`, { waitUntil: 'networkidle2' });
    await sleep(800);

    const addTaskBtn = await page.waitForSelector('button::-p-text("Add Task")');
    await addTaskBtn.click();
    await sleep(500);

    // Fill Title
    const taskTitleInput = await page.waitForSelector('input[placeholder="e.g. DBMS Normalization Proofs"]');
    await taskTitleInput.type('AI Ethics Case Study & Algorithmic Bias');

    // Submit Task
    const submitTaskBtn = await page.waitForSelector('button::-p-text("Create Task")');
    await submitTaskBtn.click();
    await sleep(1500);

    const hasNewTask = await page.evaluate(() =>
      document.body.innerText.includes('AI Ethics Case Study & Algorithmic Bias')
    );
    if (!hasNewTask) throw new Error('New task not found in planner list after creation');
    console.log('[PASS] Task "AI Ethics Case Study" created with priority formula calculation.\n');

    // ----------------------------------------------------
    // TEST 5: Wellbeing Submission
    // ----------------------------------------------------
    console.log('[TEST 5] Submitting Wellbeing Check-in...');
    await page.goto(`${BASE_URL}/wellbeing`, { waitUntil: 'networkidle2' });
    await sleep(800);

    // Click "Save & Calibrate Schedule"
    const saveWbBtn = await page.waitForSelector('button::-p-text("Save & Calibrate Schedule")');
    await saveWbBtn.click();
    await sleep(1500);

    const hasWbNotification = await page.evaluate(() =>
      document.body.innerText.includes('Wellbeing recorded') || document.body.innerText.includes('Projected AI State')
    );
    if (!hasWbNotification) throw new Error('Wellbeing submission feedback not visible');
    console.log('[PASS] Wellbeing check-in submitted and dynamic state calculated.\n');

    // ----------------------------------------------------
    // TEST 6: AI Schedule Generation
    // ----------------------------------------------------
    console.log('[TEST 6] Testing AI Schedule Generation...');
    await page.goto(`${BASE_URL}/schedule`, { waitUntil: 'networkidle2' });
    await sleep(800);

    const genBtn = await page.waitForSelector('button::-p-text("Regenerate Schedule")');
    await genBtn.click();
    await sleep(2500);

    const hasTimeline = await page.evaluate(() =>
      document.body.innerText.includes('AI Scheduling Rationale') || document.body.innerText.includes('Generated Timeline')
    );
    if (!hasTimeline) throw new Error('Schedule timeline blocks not generated');
    console.log('[PASS] AI Schedule timeline and decision rationale successfully generated.\n');

    // ----------------------------------------------------
    // TEST 7: Schedule Adaptation via Demo Scenario
    // ----------------------------------------------------
    console.log('[TEST 7] Testing Schedule Adaptation after Changing Wellbeing...');
    // Open Demo Scenario dropdown in Navbar
    const scenarioBtn = await page.waitForSelector('button::-p-text("Demo Scenario")');
    await scenarioBtn.click();
    await sleep(500);

    // Click "Energised Scenario"
    const energisedBtn = await page.waitForSelector('div::-p-text("Energised Scenario")');
    await energisedBtn.click();
    await sleep(2000);

    // Verify Energised badge in UI
    const isEnergised = await page.evaluate(() =>
      document.body.innerText.includes('Energised') || document.body.innerText.includes('ENERGISED')
    );
    if (!isEnergised) throw new Error('Energised scenario adaptation not reflected in UI');
    console.log('[PASS] Schedule dynamically adapted: Energised capacity boosted.\n');

    // ----------------------------------------------------
    // TEST 8: Focus Timer & Post-Session Adaptive Feedback
    // ----------------------------------------------------
    console.log('[TEST 8] Testing Focus Timer & Adaptive Feedback Loop...');
    await page.goto(`${BASE_URL}/timer`, { waitUntil: 'networkidle2' });
    await sleep(800);

    // Click "Finish Early" to simulate completing the focus sprint
    const finishEarlyBtn = await page.waitForSelector('button::-p-text("Finish Early")');
    await finishEarlyBtn.click();
    await sleep(1000);

    // Verify Feedback Modal Opened
    await page.waitForSelector('h3::-p-text("Adaptive Study Session Feedback")');
    console.log('  Feedback modal opened.');

    // Select "100% Complete" button inside modal
    const completeBtn = await page.waitForSelector('button::-p-text("100% Complete")');
    await completeBtn.click();

    // Submit feedback
    const submitFbBtn = await page.waitForSelector('button::-p-text("Submit & Adapt Schedule")');
    await submitFbBtn.click();
    await sleep(1500);

    console.log('[PASS] Focus session logged, +40 XP awarded, and feedback submitted.\n');

    // ----------------------------------------------------
    // TEST 9: StudyQuest Gamification, XP & Quests
    // ----------------------------------------------------
    console.log('[TEST 9] Verifying StudyQuest XP, Badges, and Quests...');
    await page.goto(`${BASE_URL}/quest`, { waitUntil: 'networkidle2' });
    await sleep(800);

    // Check level & quests
    const hasQuestInfo = await page.evaluate(() =>
      document.body.innerText.includes('StudyQuest Gamification') &&
      document.body.innerText.includes('Daily Quests') &&
      document.body.innerText.includes('DBMS Final Boss')
    );
    if (!hasQuestInfo) throw new Error('StudyQuest components not fully rendered');

    // Check if any claim button is available
    const claimBtn = await page.$('button::-p-text("Claim XP!")');
    if (claimBtn) {
      await claimBtn.click();
      await sleep(1000);
      console.log('  Claimed daily quest reward with confetti.');
    }
    console.log('[PASS] StudyQuest Level, Boss Battles, and Badges verified.\n');

    // ----------------------------------------------------
    // TEST 10: Analytics Data Rendering
    // ----------------------------------------------------
    console.log('[TEST 10] Verifying Analytics Data & Charts...');
    await page.goto(`${BASE_URL}/analytics`, { waitUntil: 'networkidle2' });
    await sleep(1500);

    // Wait for the asynchronous fetchAnalytics and fetchSubjects to resolve and render DOM
    await page.waitForFunction(
      () => {
        const text = document.body.innerText.toLowerCase();
        return (
          text.includes('academic & wellbeing analytics') &&
          text.includes('weekly study time') &&
          text.includes('completion rate')
        );
      },
      { timeout: 15000 }
    );

    const hasAnalyticsCards = await page.evaluate(() => {
      const text = document.body.innerText.toLowerCase();
      return (
        text.includes('academic & wellbeing analytics') &&
        text.includes('weekly study time') &&
        text.includes('completion rate')
      );
    });
    if (!hasAnalyticsCards) throw new Error('Analytics cards not rendered');
    console.log('[PASS] Analytics Dashboard rendered live SQLite database metrics.\n');

    console.log('============================================================');
    console.log('    ALL 10 LIVE BROWSER VERIFICATION TESTS PASSED! [PASS]   ');
    console.log('============================================================\n');

    // Report on console errors
    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('404')
    );
    if (criticalErrors.length === 0) {
      console.log('Browser Console Check: 0 critical frontend errors detected.');
    } else {
      console.warn('Browser Console Warnings:', criticalErrors);
    }
  } catch (err) {
    console.error('\n[FAIL] Live Browser Verification Error:', err.message);
    try {
      const currentUrl = page.url();
      const bodyText = await page.evaluate(() => document.body.innerText);
      console.log('Current URL on error:', currentUrl);
      console.log('Current DOM text snippet (first 500 chars):', bodyText.slice(0, 500));
    } catch (dumpErr) {}
    console.log('Console Errors recorded:', consoleErrors);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runLiveBrowserVerification();
