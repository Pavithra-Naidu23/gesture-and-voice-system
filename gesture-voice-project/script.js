const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');
const webcam = document.getElementById('webcam');
const canvas = document.getElementById('output_canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const gestureLabel = document.getElementById('gesture-label');
const voiceOut = document.getElementById('voice-out');
const camBtn = document.getElementById('camBtn');
const voiceBtn = document.getElementById('voiceBtn');
const toast = document.getElementById('notification-toast');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const commandResult = document.getElementById('command-result');
const starRating = document.getElementById('starRating');
const ratingLabel = document.getElementById('ratingLabel');
const feedbackText = document.getElementById('feedbackText');
const content = document.querySelector('.content');
const loveResponse = document.getElementById('loveResponse');
const loveMessage = document.getElementById('loveMessage');
const assistantResponse = document.getElementById('assistantResponse');
const assistantMessage = document.getElementById('assistantMessage');
const loginGate = document.getElementById('loginGate');
const mainLoginForm = document.getElementById('mainLoginForm');
const signupForm = document.getElementById('signupForm');
const resetForm = document.getElementById('resetForm');
const loginIdentifier = document.getElementById('loginIdentifier');
const loginPassword = document.getElementById('loginPassword');
const signupEmail = document.getElementById('signupEmail');
const signupUsername = document.getElementById('signupUsername');
const signupPassword = document.getElementById('signupPassword');
const signupConfirmPassword = document.getElementById('signupConfirmPassword');
const securityQuestion = document.getElementById('securityQuestion');
const securityAnswer = document.getElementById('securityAnswer');
const resetIdentifier = document.getElementById('resetIdentifier');
const resetSecurityAnswer = document.getElementById('resetSecurityAnswer');
const resetNewPassword = document.getElementById('resetNewPassword');
const resetConfirmPassword = document.getElementById('resetConfirmPassword');
const resetSecurityPrompt = document.getElementById('resetSecurityPrompt');
const mainLoginHint = document.getElementById('mainLoginHint');
const showLoginTab = document.getElementById('showLoginTab');
const showSignupTab = document.getElementById('showSignupTab');
const showResetTab = document.getElementById('showResetTab');
const logoutBtn = document.getElementById('logoutBtn');
const signupSteps = document.querySelectorAll('#signupForm .auth-step');
const resetSteps = document.querySelectorAll('#resetForm .auth-step');
const signupStepIndicator = document.getElementById('signupStepIndicator');
const resetStepIndicator = document.getElementById('resetStepIndicator');
const signupPrevBtn = document.getElementById('signupPrevBtn');
const signupNextBtn = document.getElementById('signupNextBtn');
const signupSubmitBtn = document.getElementById('signupSubmitBtn');
const resetPrevBtn = document.getElementById('resetPrevBtn');
const resetNextBtn = document.getElementById('resetNextBtn');
const resetSubmitBtn = document.getElementById('resetSubmitBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');

const FEEDBACK_STORAGE_KEY = 'touchless-tech-feedback-list';
const MAIN_USERS_KEY = 'touchless-tech-users';
const MAIN_SESSION_KEY = 'touchless-tech-main-session';

let isCamEnabled = false;
let isVoiceEnabled = false;
let recognition = null;
let lastGestureTime = 0;
let currentZoom = 1;
let currentRating = 0;
let toastTimer = null;
let previousWristX = null;
let currentUser = null;
let signupStep = 1;
let resetStep = 1;
let isAssistantSpeaking = false;
let assistantAbortController = null;
let cachedAssistantApiKey = null;
let managedSiteWindow = null;

const gestureDebounce = 700;
const SCROLL_AMOUNT = 220;
const ratingMessages = {
    0: 'No rating yet',
    1: 'Needs improvement',
    2: 'Fair experience',
    3: 'Good experience',
    4: 'Very good experience',
    5: 'Excellent experience'
};

let hands = null;
if (typeof Hands !== 'undefined') {
    hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });
    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6,
        selfieMode: true
    });
    hands.onResults(onResults);
}

function getUsers() {
    try {
        const raw = localStorage.getItem(MAIN_USERS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.warn('Unable to read users:', error);
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem(MAIN_USERS_KEY, JSON.stringify(users));
}

function findUser(identifier) {
    const normalized = identifier.trim().toLowerCase();
    return getUsers().find((user) =>
        user.email.toLowerCase() === normalized || user.username.toLowerCase() === normalized
    );
}

function getStoredFeedback() {
    try {
        const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.warn('Unable to read feedback list:', error);
        return [];
    }
}

function saveFeedbackList(list) {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(list));
}

function readMainSession() {
    try {
        const raw = sessionStorage.getItem(MAIN_SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        return null;
    }
}

function saveMainSession(user) {
    sessionStorage.setItem(MAIN_SESSION_KEY, JSON.stringify(user));
}

function clearMainSession() {
    sessionStorage.removeItem(MAIN_SESSION_KEY);
}

function setSystemStatus(text, color) {
    if (statusText) statusText.textContent = text;
    if (statusDot) statusDot.style.backgroundColor = color;
}

function setLastAction(text) {
    if (commandResult) commandResult.textContent = `Last action: ${text}`;
}

function updateGestureLabel(text) {
    if (gestureLabel) gestureLabel.textContent = text;
}

function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200);
}

function hideLoveResponse() {
    loveResponse?.classList.add('hidden');
    if (loveMessage) loveMessage.textContent = '';
}

function updateThemeToggleIcon() {
    if (!themeToggleBtn) return;
    const isDark = document.body.classList.contains('dark-mode');
    themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
    themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
}

function updateAssistantResponse(message) {
    if (assistantMessage) {
        assistantMessage.textContent = message;
    }
    assistantResponse?.classList.remove('hidden');
}

function hideAssistantResponse() {
    assistantResponse?.classList.add('hidden');
    if (assistantMessage) {
        assistantMessage.textContent = '';
    }
}

function showLoveResponse() {
    const username = currentUser?.username || 'friend';
    if (loveMessage) {
        loveMessage.textContent = `I love you too, ${username}`;
    }
    loveResponse?.classList.remove('hidden');
    updateAssistantResponse(`I love you too, ${username}`);
}

async function getAssistantApiKey() {
    if (cachedAssistantApiKey) {
        return cachedAssistantApiKey;
    }

    const configuredKey = window.config?.getApiKey?.('voice') || window.config?.apiKey || '';
    if (configuredKey && configuredKey !== 'your_api_key_here') {
        cachedAssistantApiKey = configuredKey.trim().replace(/^"|"$/g, '');
        return cachedAssistantApiKey;
    }

    return '';
}

function speakAssistantResponse(message) {
    if (!('speechSynthesis' in window) || !message) {
        return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = 1;
    utterance.pitch = 1;
    isAssistantSpeaking = true;
    utterance.onend = () => {
        isAssistantSpeaking = false;
    };
    utterance.onerror = () => {
        isAssistantSpeaking = false;
    };
    window.speechSynthesis.speak(utterance);
}

async function askVoiceAssistant(userText) {
    const apiKey = await getAssistantApiKey();
    if (!apiKey) {
        updateAssistantResponse('I am ready for open-ended voice questions once the AI key is available.');
        showToast('AI assistant is not configured yet');
        return;
    }

    if (assistantAbortController) {
        assistantAbortController.abort();
    }

    assistantAbortController = new AbortController();

    try {
        setSystemStatus('Assistant Thinking', '#f59e0b');
        updateAssistantResponse('Thinking...');

        const response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-5-mini',
                input: [
                    {
                        role: 'system',
                        content: [
                            {
                                type: 'input_text',
                                text: 'You are a friendly voice assistant inside a gesture and voice web app. Reply clearly, conversationally, and briefly. If the user asks for factual info, answer directly. If the request is unsafe or impossible, say so simply.'
                            }
                        ]
                    },
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'input_text',
                                text: userText
                            }
                        ]
                    }
                ]
            }),
            signal: assistantAbortController.signal
        });

        if (!response.ok) {
            throw new Error(`Assistant API error ${response.status}`);
        }

        const data = await response.json();
        const assistantText =
            data.output_text ||
            data.output?.flatMap((item) => item.content || []).map((item) => item.text || '').join(' ').trim() ||
            'I could not generate a response.';

        updateAssistantResponse(assistantText);
        speakAssistantResponse(assistantText);
        setLastAction(`Assistant: ${userText}`);
        setSystemStatus('Voice Active', '#ff6b6b');
    } catch (error) {
        if (error.name === 'AbortError') {
            return;
        }
        console.error('Assistant request failed:', error);
        updateAssistantResponse('Sorry, I could not reach the AI assistant right now.');
        showToast('Assistant request failed');
        setSystemStatus(isCamEnabled ? 'Camera Active' : 'System Idle', isCamEnabled ? '#4ecdc4' : '#888');
    }
}

function setAuthMode(mode) {
    const forms = { login: mainLoginForm, signup: signupForm, reset: resetForm };
    Object.entries(forms).forEach(([key, form]) => form?.classList.toggle('hidden', key !== mode));
    showLoginTab?.classList.toggle('active', mode === 'login');
    showSignupTab?.classList.toggle('active', mode === 'signup');
    showResetTab?.classList.toggle('active', mode === 'reset');
    if (mode === 'signup') {
        signupStep = 1;
        updateSignupStep();
    }
    if (mode === 'reset') {
        resetStep = 1;
        updateResetStep();
        updateResetPrompt();
    }
}

function updateSignupStep() {
    signupSteps.forEach((step, index) => step.classList.toggle('active', index + 1 === signupStep));
    if (signupStepIndicator) signupStepIndicator.textContent = `Step ${signupStep} of 3`;
    signupPrevBtn?.classList.toggle('hidden', signupStep === 1);
    signupNextBtn?.classList.toggle('hidden', signupStep === 3);
    signupSubmitBtn?.classList.toggle('hidden', signupStep !== 3);
}

function updateResetStep() {
    resetSteps.forEach((step, index) => step.classList.toggle('active', index + 1 === resetStep));
    if (resetStepIndicator) resetStepIndicator.textContent = `Step ${resetStep} of 2`;
    resetPrevBtn?.classList.toggle('hidden', resetStep === 1);
    resetNextBtn?.classList.toggle('hidden', resetStep === 2);
    resetSubmitBtn?.classList.toggle('hidden', resetStep !== 2);
}

function openSite(url, label) {
    managedSiteWindow = window.open(url, 'touchlessTechExternal');
    if (managedSiteWindow && !managedSiteWindow.closed) {
        managedSiteWindow.focus();
    }
    showToast(label);
}

function returnToDashboard() {
    if (managedSiteWindow && !managedSiteWindow.closed) {
        managedSiteWindow.close();
        managedSiteWindow = null;
    }
    showSection('home');
    window.focus();
    updateAssistantResponse('Returned to the Touchless Tech dashboard.');
}

function updateResetPrompt() {
    if (!resetSecurityPrompt) return;
    const identifier = resetIdentifier?.value.trim() || '';
    if (!identifier) {
        resetSecurityPrompt.textContent = 'Enter your email or username to see your security question.';
        return;
    }
    const user = findUser(identifier);
    resetSecurityPrompt.textContent = user
        ? `Security question: ${user.securityQuestion}`
        : 'No account found for that email or username.';
}

function applyMainAuthState() {
    currentUser = readMainSession();
    const isLoggedIn = Boolean(currentUser?.username);
    document.body.classList.toggle('app-locked', !isLoggedIn);
    loginGate?.classList.toggle('hidden', isLoggedIn);
    if (!isLoggedIn) setAuthMode('login');
}

function handleSignup(event) {
    event.preventDefault();
    const email = signupEmail?.value.trim() || '';
    const username = signupUsername?.value.trim() || '';
    const password = signupPassword?.value || '';
    const confirmPassword = signupConfirmPassword?.value || '';
    const question = securityQuestion?.value.trim() || '';
    const answer = securityAnswer?.value.trim() || '';
    if (!email || !username || !password || !confirmPassword || !question || !answer) {
        mainLoginHint.textContent = 'Please fill in all sign up fields.';
        return;
    }
    if (password !== confirmPassword) {
        mainLoginHint.textContent = 'Passwords do not match.';
        return;
    }
    const users = getUsers();
    const exists = users.some((user) =>
        user.email.toLowerCase() === email.toLowerCase() || user.username.toLowerCase() === username.toLowerCase()
    );
    if (exists) {
        mainLoginHint.textContent = 'That email or username is already registered.';
        return;
    }
    users.push({
        email,
        username,
        password,
        securityQuestion: question,
        securityAnswer: answer.toLowerCase()
    });
    saveUsers(users);
    signupForm?.reset();
    mainLoginHint.textContent = 'Account created. Login with your email or username and saved password.';
    showToast('Account created successfully');
    setAuthMode('login');
}

function handleMainLogin(event) {
    event.preventDefault();
    const identifier = loginIdentifier?.value.trim() || '';
    const password = loginPassword?.value || '';
    const user = findUser(identifier);
    if (!user || user.password !== password) {
        mainLoginHint.textContent = 'Invalid email/username or password.';
        return;
    }
    currentUser = { email: user.email, username: user.username };
    saveMainSession(currentUser);
    mainLoginForm?.reset();
    mainLoginHint.textContent = `Welcome back, ${user.username}.`;
    applyMainAuthState();
    setLastAction('Logged in');
    showToast('Login successful');
}

function handleReset(event) {
    event.preventDefault();
    const identifier = resetIdentifier?.value.trim() || '';
    const answer = resetSecurityAnswer?.value.trim().toLowerCase() || '';
    const newPassword = resetNewPassword?.value || '';
    const confirmPassword = resetConfirmPassword?.value || '';
    const users = getUsers();
    const normalized = identifier.toLowerCase();
    const userIndex = users.findIndex((user) =>
        user.email.toLowerCase() === normalized || user.username.toLowerCase() === normalized
    );
    if (userIndex === -1) {
        mainLoginHint.textContent = 'No account found for that email or username.';
        return;
    }
    if (users[userIndex].securityAnswer !== answer) {
        mainLoginHint.textContent = 'Security answer is incorrect.';
        return;
    }
    if (newPassword !== confirmPassword) {
        mainLoginHint.textContent = 'New passwords do not match.';
        return;
    }
    users[userIndex].password = newPassword;
    saveUsers(users);
    resetForm?.reset();
    updateResetPrompt();
    mainLoginHint.textContent = 'Password reset successful. Login with your new password.';
    showToast('Password reset successful');
    setAuthMode('login');
}

function validateSignupStep() {
    if (signupStep === 1 && (!signupEmail?.value.trim() || !signupUsername?.value.trim())) {
        mainLoginHint.textContent = 'Please enter email and username to continue.';
        return false;
    }
    if (signupStep === 2 && (!signupPassword?.value || !signupConfirmPassword?.value)) {
        mainLoginHint.textContent = 'Please enter and confirm your password.';
        return false;
    }
    return true;
}

function validateResetStep() {
    if (resetStep === 1 && (!resetIdentifier?.value.trim() || !resetSecurityAnswer?.value.trim())) {
        mainLoginHint.textContent = 'Please enter your account and security answer to continue.';
        return false;
    }
    return true;
}

function nextSignupStep() {
    if (!validateSignupStep() || signupStep >= 3) return;
    signupStep += 1;
    updateSignupStep();
}

function previousSignupStep() {
    if (signupStep <= 1) return;
    signupStep -= 1;
    updateSignupStep();
}

function nextResetStep() {
    if (!validateResetStep() || resetStep >= 2) return;
    resetStep += 1;
    updateResetStep();
}

function previousResetStep() {
    if (resetStep <= 1) return;
    resetStep -= 1;
    updateResetStep();
}

function logoutMainApp() {
    if (isVoiceEnabled) stopVoiceRecognition();
    if (isCamEnabled) stopCamera();
    clearMainSession();
    currentUser = null;
    hideLoveResponse();
    hideAssistantResponse();
    mainLoginHint.textContent = 'Create an account first if you are a new user.';
    applyMainAuthState();
    showToast('Logged out');
}

function showSection(sectionId, event) {
    if (!sectionId) return;
    pages.forEach((page) => page.classList.remove('active'));
    navItems.forEach((item) => item.classList.remove('active'));
    const targetPage = document.getElementById(sectionId);
    if (targetPage) targetPage.classList.add('active');
    const activeItem = event?.currentTarget || document.querySelector(`.nav-item[data-section="${sectionId}"]`);
    if (activeItem) activeItem.classList.add('active');
    goToTop(false);
    setLastAction(`Opened ${sectionId}`);
    showToast(`Opened ${sectionId}`);
}

function navigateTo(sectionId) {
    showSection(sectionId);
}

function getScrollTarget() {
    return content || document.scrollingElement || document.documentElement;
}

function normalizeCommand(command) {
    return command.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function commandIncludes(command, phrases) {
    return phrases.some((phrase) => command.includes(phrase));
}

function clearTranscript() {
    if (voiceOut) voiceOut.textContent = 'Waiting for speech...';
}

function changeSection(direction) {
    const items = Array.from(navItems);
    const currentIndex = items.findIndex((item) => item.classList.contains('active'));
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + direction + items.length) % items.length;
    showSection(items[nextIndex].dataset.section);
}

function scrollPageDown() {
    getScrollTarget().scrollBy({ top: SCROLL_AMOUNT, behavior: 'smooth' });
    showToast('Scrolled down');
}

function scrollPageUp() {
    getScrollTarget().scrollBy({ top: -SCROLL_AMOUNT, behavior: 'smooth' });
    showToast('Scrolled up');
}

function scrollPageLeft() {
    getScrollTarget().scrollBy({ left: -SCROLL_AMOUNT, behavior: 'smooth' });
    showToast('Scrolled left');
}

function scrollPageRight() {
    getScrollTarget().scrollBy({ left: SCROLL_AMOUNT, behavior: 'smooth' });
    showToast('Scrolled right');
}

function pageDown() {
    getScrollTarget().scrollBy({ top: Math.max(320, window.innerHeight * 0.65), behavior: 'smooth' });
    showToast('Page down');
}

function pageUp() {
    getScrollTarget().scrollBy({ top: -Math.max(320, window.innerHeight * 0.65), behavior: 'smooth' });
    showToast('Page up');
}

function goToTop(showMessage = true) {
    getScrollTarget().scrollTo({ top: 0, behavior: 'smooth' });
    if (showMessage) showToast('Moved to top');
}

function goToBottom() {
    const target = getScrollTarget();
    const maxTop = Math.max(0, target.scrollHeight - target.clientHeight);
    target.scrollTo({ top: maxTop, behavior: 'smooth' });
    showToast('Moved to bottom');
}

function zoomIn() {
    currentZoom = Math.min(1.8, currentZoom + 0.1);
    if (content) {
        content.style.transform = `scale(${currentZoom})`;
        content.style.transformOrigin = 'top center';
    }
    showToast('Zoomed in');
}

function zoomOut() {
    currentZoom = Math.max(0.8, currentZoom - 0.1);
    if (content) {
        content.style.transform = `scale(${currentZoom})`;
        content.style.transformOrigin = 'top center';
    }
    showToast('Zoomed out');
}

function resetView() {
    currentZoom = 1;
    if (content) {
        content.style.transform = 'scale(1)';
        content.style.transformOrigin = 'top center';
    }
    goToTop(false);
    showToast('View reset');
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    updateThemeToggleIcon();
    showToast('Theme toggled');
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => showToast('Fullscreen enabled')).catch(() => showToast('Fullscreen failed'));
        return;
    }
    document.exitFullscreen().then(() => showToast('Exited fullscreen')).catch(() => showToast('Unable to exit fullscreen'));
}

function rotateContent() {
    if (!content) return;
    content.style.transition = 'transform 0.5s ease';
    content.style.transformOrigin = 'top center';
    content.style.transform = `scale(${currentZoom}) rotate(360deg)`;
    window.setTimeout(() => {
        content.style.transform = `scale(${currentZoom})`;
    }, 500);
    showToast('Rotated view');
}

function refreshPage() {
    showToast('Refreshing page');
    window.setTimeout(() => window.location.reload(), 250);
}

function toggleCamera() {
    if (isCamEnabled) stopCamera();
    else startCamera();
}

async function startCamera() {
    if (!webcam || !canvas) {
        showToast('Camera elements are missing.');
        return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
        showToast('Camera access is not supported in this browser.');
        return;
    }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: false
        });
        webcam.srcObject = stream;
        await webcam.play();
        canvas.width = webcam.videoWidth || 1280;
        canvas.height = webcam.videoHeight || 720;
        previousWristX = null;
        isCamEnabled = true;
        if (camBtn) camBtn.textContent = 'Stop Camera';
        setSystemStatus('Camera Active', '#4ecdc4');
        setLastAction('Camera started');
        showToast('Camera started');
        if (hands) detectHands();
        else updateGestureLabel('Gesture tracking unavailable');
    } catch (error) {
        const message = error.name === 'NotAllowedError'
            ? 'Camera access denied.'
            : error.name === 'NotFoundError'
            ? 'No camera found.'
            : `Camera failed: ${error.message}`;
        showToast(message);
    }
}

function stopCamera() {
    if (webcam?.srcObject) webcam.srcObject.getTracks().forEach((track) => track.stop());
    if (webcam) webcam.srcObject = null;
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    isCamEnabled = false;
    previousWristX = null;
    if (camBtn) camBtn.textContent = 'Start Camera';
    updateGestureLabel('No Gesture');
    setSystemStatus(isVoiceEnabled ? 'Voice Active' : 'System Idle', isVoiceEnabled ? '#ff6b6b' : '#888');
    setLastAction('Camera stopped');
    showToast('Camera stopped');
}

async function detectHands() {
    if (!isCamEnabled || !hands || !webcam) return;
    try {
        await hands.send({ image: webcam });
    } catch (error) {
        console.warn('Hand tracking error:', error);
    }
    if (isCamEnabled) requestAnimationFrame(detectHands);
}

function onResults(results) {
    if (!ctx || !canvas || !results.image) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    if (!results.multiHandLandmarks?.length) {
        previousWristX = null;
        updateGestureLabel('No Gesture');
        return;
    }
    const handLandmarks = results.multiHandLandmarks;
    const detectedGestures = [];
    handLandmarks.forEach((landmarks) => {
        if (typeof drawConnectors === 'function' && typeof HAND_CONNECTIONS !== 'undefined') {
            drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: '#4ecdc4', lineWidth: 3 });
        }
        if (typeof drawLandmarks === 'function') {
            drawLandmarks(ctx, landmarks, { color: '#ff6b6b', lineWidth: 2 });
        }
        const gesture = detectGesture(landmarks);
        detectedGestures.push(gesture);
    });
    const combinedGesture = detectCombinedGesture(handLandmarks, detectedGestures);
    const gestureToRun = combinedGesture || detectedGestures[0] || 'No Gesture';
    updateGestureLabel(gestureToRun);
    if (Date.now() - lastGestureTime > gestureDebounce) {
        executeGestureCommand(gestureToRun);
        lastGestureTime = Date.now();
    }
}

function distance(pointA, pointB) {
    return Math.hypot(pointA.x - pointB.x, pointA.y - pointB.y);
}

function detectGesture(landmarks) {
    const wrist = landmarks[0];
    const indexUp = landmarks[8].y < landmarks[6].y;
    const middleUp = landmarks[12].y < landmarks[10].y;
    const ringUp = landmarks[16].y < landmarks[14].y;
    const pinkyUp = landmarks[20].y < landmarks[18].y;
    const thumbOut = Math.abs(landmarks[4].x - landmarks[2].x) > 0.05;
    const raisedFingerCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;
    if (!thumbOut && !indexUp && !middleUp && !ringUp && !pinkyUp) return 'Fist';
    if (thumbOut && indexUp && middleUp && ringUp && pinkyUp) return 'Open Hand';
    if (indexUp && middleUp && !ringUp && !pinkyUp && !thumbOut) return 'Peace';
    if (indexUp && !middleUp && !ringUp && !pinkyUp) return 'Point';
    if (!thumbOut && !indexUp && !middleUp && !ringUp && pinkyUp) return 'Little Finger';
    if (thumbOut && raisedFingerCount <= 1 && landmarks[4].y < wrist.y) return 'Thumbs Up';
    if (thumbOut && raisedFingerCount <= 1 && landmarks[4].y > wrist.y) return 'Thumbs Down';
    if (thumbOut && indexUp && !middleUp && !ringUp && pinkyUp) return 'ILY';
    if (distance(landmarks[4], landmarks[8]) < 0.05 && !ringUp && !pinkyUp) return 'OK';
    if (thumbOut && indexUp && middleUp && !ringUp && !pinkyUp && distance(landmarks[8], landmarks[12]) < 0.04) return 'Crossed Fingers';
    if (indexUp && !middleUp && !ringUp && pinkyUp && !thumbOut) return 'Rock';
    if (indexUp && middleUp && ringUp && !pinkyUp && !thumbOut) return 'Three';
    if (indexUp && middleUp && ringUp && pinkyUp && !thumbOut) return 'Four';
    return 'Unknown';
}

function isThumbOnlyPose(landmarks) {
    const wrist = landmarks[0];
    const indexFolded = landmarks[8].y >= landmarks[6].y;
    const middleFolded = landmarks[12].y >= landmarks[10].y;
    const ringFolded = landmarks[16].y >= landmarks[14].y;
    const pinkyFolded = landmarks[20].y >= landmarks[18].y;
    const thumbExtended = Math.abs(landmarks[4].x - landmarks[2].x) > 0.04;
    return {
        wrist,
        thumbExtended,
        folded: indexFolded && middleFolded && ringFolded && pinkyFolded
    };
}

function detectCombinedGesture(handLandmarks, gestures) {
    if (handLandmarks.length < 2) return null;

    const thumbStates = handLandmarks.map((landmarks, index) => {
        const pose = isThumbOnlyPose(landmarks);
        const directUp = pose.thumbExtended && pose.folded && landmarks[4].y < pose.wrist.y;
        const directDown = pose.thumbExtended && pose.folded && landmarks[4].y > pose.wrist.y;

        return {
            up: directUp || gestures[index] === 'Thumbs Up',
            down: directDown || gestures[index] === 'Thumbs Down'
        };
    });

    const thumbsUpCount = thumbStates.filter((state) => state.up).length;
    const thumbsDownCount = thumbStates.filter((state) => state.down).length;

    if (thumbsUpCount >= 2) return 'Two Thumbs Up';
    return null;
}

function executeGestureCommand(gesture) {
    switch (gesture) {
        case 'Fist': scrollPageDown(); break;
        case 'Peace': scrollPageUp(); break;
        case 'Open Hand': openSite('https://www.google.com', 'Opened Google'); break;
        case 'Little Finger': returnToDashboard(); break;
        case 'Thumbs Up': openSite('https://web.whatsapp.com', 'Opened WhatsApp'); break;
        case 'Thumbs Down': openSite('https://www.instagram.com', 'Opened Instagram'); break;
        case 'Point': openSite('https://mail.google.com', 'Opened Gmail'); break;
        case 'Crossed Fingers': refreshPage(); break;
        case 'Rock': openSite('https://www.youtube.com', 'Opened YouTube'); break;
        case 'Three': showSection('commands'); break;
        case 'Four': toggleDarkMode(); break;
        case 'ILY': showLoveResponse(); break;
        case 'Two Thumbs Up':
            showSection('feedback');
            setRating(5);
            if (feedbackText && !feedbackText.value.trim()) {
                feedbackText.value = 'Auto-submitted from two thumbs up gesture.';
            }
            sendFeedback();
            updateAssistantResponse('Feedback submitted successfully with a 5 star rating.');
            speakAssistantResponse('Feedback submitted successfully.');
            break;
        default: return;
    }
    setLastAction(`Gesture: ${gesture}`);
}

function createRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    const instance = new SpeechRecognition();
    instance.continuous = true;
    instance.interimResults = true;
    instance.lang = 'en-US';
    instance.onstart = () => {
        isVoiceEnabled = true;
        if (voiceBtn) voiceBtn.textContent = 'Stop Voice';
        setSystemStatus('Voice Active', '#ff6b6b');
        setLastAction('Voice started');
        showToast('Listening...');
    };
    instance.onresult = (event) => {
        const result = event.results[event.results.length - 1];
        const transcript = result[0].transcript.trim();
        if (voiceOut) voiceOut.textContent = transcript;
        if (result.isFinal) executeVoiceCommand(transcript);
    };
    instance.onerror = (event) => showToast(`Voice error: ${event.error}`);
    instance.onend = () => {
        if (isVoiceEnabled) instance.start();
        else setSystemStatus(isCamEnabled ? 'Camera Active' : 'System Idle', isCamEnabled ? '#4ecdc4' : '#888');
    };
    return instance;
}

function startVoiceRecognition() {
    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
        showToast('Voice recognition is not supported in this browser.');
        return;
    }
    recognition = createRecognition();
    recognition?.start();
}

function stopVoiceRecognition() {
    isVoiceEnabled = false;
    recognition?.stop();
    if (voiceBtn) voiceBtn.textContent = 'Start Voice';
    setSystemStatus(isCamEnabled ? 'Camera Active' : 'System Idle', isCamEnabled ? '#4ecdc4' : '#888');
    setLastAction('Voice stopped');
    showToast('Voice stopped');
}

function executeVoiceCommand(command) {
    const normalizedCommand = normalizeCommand(command);
    let worked = false;
    let responseMessage = '';
    if (commandIncludes(normalizedCommand, ['scroll down', 'go down', 'move down'])) {
        scrollPageDown(); worked = true; responseMessage = 'Scrolled down.';
    } else if (commandIncludes(normalizedCommand, ['scroll up', 'go up', 'move up'])) {
        scrollPageUp(); worked = true; responseMessage = 'Scrolled up.';
    } else if (commandIncludes(normalizedCommand, ['scroll left', 'move left'])) {
        scrollPageLeft(); worked = true; responseMessage = 'Scrolled left.';
    } else if (commandIncludes(normalizedCommand, ['scroll right', 'move right'])) {
        scrollPageRight(); worked = true; responseMessage = 'Scrolled right.';
    } else if (commandIncludes(normalizedCommand, ['page down', 'pagedown', 'next page'])) {
        pageDown(); worked = true; responseMessage = 'Moved one page down.';
    } else if (commandIncludes(normalizedCommand, ['page up', 'pageup', 'previous page'])) {
        pageUp(); worked = true; responseMessage = 'Moved one page up.';
    } else if (commandIncludes(normalizedCommand, ['go home', 'dashboard', 'open home'])) {
        returnToDashboard(); worked = true; responseMessage = 'Returned to the dashboard.';
    } else if (commandIncludes(normalizedCommand, ['open commands', 'show commands', 'command list'])) {
        showSection('commands'); worked = true; responseMessage = 'Opened command list.';
    } else if (commandIncludes(normalizedCommand, ['open about', 'about system'])) {
        showSection('about'); worked = true; responseMessage = 'Opened about page.';
    } else if (commandIncludes(normalizedCommand, ['open feedback', 'show feedback', 'feedback'])) {
        showSection('feedback'); worked = true; responseMessage = 'Opened feedback page.';
    } else if (commandIncludes(normalizedCommand, ['next section'])) {
        changeSection(1); worked = true; responseMessage = 'Moved to the next section.';
    } else if (commandIncludes(normalizedCommand, ['previous section', 'back section'])) {
        changeSection(-1); worked = true; responseMessage = 'Moved to the previous section.';
    } else if (commandIncludes(normalizedCommand, ['go top', 'top of page'])) {
        goToTop(); worked = true; responseMessage = 'Moved to the top of the page.';
    } else if (commandIncludes(normalizedCommand, ['go bottom', 'bottom of page'])) {
        goToBottom(); worked = true; responseMessage = 'Moved to the bottom of the page.';
    } else if (commandIncludes(normalizedCommand, ['dark mode'])) {
        toggleDarkMode(); worked = true; responseMessage = 'Theme changed.';
    } else if (commandIncludes(normalizedCommand, ['zoom in'])) {
        zoomIn(); worked = true; responseMessage = 'Zoomed in.';
    } else if (commandIncludes(normalizedCommand, ['zoom out'])) {
        zoomOut(); worked = true; responseMessage = 'Zoomed out.';
    } else if (commandIncludes(normalizedCommand, ['full screen', 'fullscreen'])) {
        toggleFullscreen(); worked = true; responseMessage = 'Toggled fullscreen.';
    } else if (commandIncludes(normalizedCommand, ['refresh', 'reload', 'restart'])) {
        refreshPage(); worked = true; responseMessage = 'Refreshing the page.';
    } else if (commandIncludes(normalizedCommand, ['start camera', 'camera on'])) {
        if (!isCamEnabled) startCamera();
        worked = true; responseMessage = 'Camera started.';
    } else if (commandIncludes(normalizedCommand, ['stop camera', 'camera off'])) {
        if (isCamEnabled) stopCamera();
        worked = true; responseMessage = 'Camera stopped.';
    } else if (commandIncludes(normalizedCommand, ['start voice', 'voice on'])) {
        if (!isVoiceEnabled) startVoiceRecognition();
        worked = true; responseMessage = 'Voice assistant started.';
    } else if (commandIncludes(normalizedCommand, ['stop voice', 'voice off'])) {
        if (isVoiceEnabled) stopVoiceRecognition();
        worked = true; responseMessage = 'Voice assistant stopped.';
    } else if (commandIncludes(normalizedCommand, ['clear transcript'])) {
        clearTranscript(); showToast('Transcript cleared'); worked = true; responseMessage = 'Transcript cleared.';
    } else if (commandIncludes(normalizedCommand, ['hello'])) {
        worked = true; responseMessage = `Hello, ${currentUser?.username || 'there'}.`;
    } else if (commandIncludes(normalizedCommand, ['i love you'])) {
        showLoveResponse(); worked = true; responseMessage = `I love you too, ${currentUser?.username || 'friend'}.`;
    } else if (commandIncludes(normalizedCommand, ['thank you', 'thanks'])) {
        worked = true; responseMessage = `You are welcome, ${currentUser?.username || 'friend'}.`;
    } else if (commandIncludes(normalizedCommand, ['goodbye', 'bye'])) {
        worked = true; responseMessage = 'Goodbye.';
    } else if (commandIncludes(normalizedCommand, ['help me', 'emergency', 'attention'])) {
        worked = true; responseMessage = 'Help requested.';
    } else if (commandIncludes(normalizedCommand, ['yes'])) {
        worked = true; responseMessage = 'Confirmed.';
    } else if (commandIncludes(normalizedCommand, ['no'])) {
        worked = true; responseMessage = 'Cancelled.';
    } else if (commandIncludes(normalizedCommand, ['time'])) {
        responseMessage = `The time is ${new Date().toLocaleTimeString()}.`; showToast(new Date().toLocaleTimeString()); worked = true;
    } else if (commandIncludes(normalizedCommand, ['date'])) {
        responseMessage = `Today's date is ${new Date().toLocaleDateString()}.`; showToast(new Date().toLocaleDateString()); worked = true;
    } else if (commandIncludes(normalizedCommand, ['open google'])) {
        openSite('https://www.google.com', 'Opened Google'); worked = true; responseMessage = 'Opened Google.';
    } else if (commandIncludes(normalizedCommand, ['open youtube'])) {
        openSite('https://www.youtube.com', 'Opened YouTube'); worked = true; responseMessage = 'Opened YouTube.';
    } else if (commandIncludes(normalizedCommand, ['open gmail'])) {
        openSite('https://mail.google.com', 'Opened Gmail'); worked = true; responseMessage = 'Opened Gmail.';
    } else if (commandIncludes(normalizedCommand, ['open whatsapp'])) {
        openSite('https://web.whatsapp.com', 'Opened WhatsApp'); worked = true; responseMessage = 'Opened WhatsApp.';
    } else if (commandIncludes(normalizedCommand, ['open facebook'])) {
        openSite('https://www.facebook.com', 'Opened Facebook'); worked = true; responseMessage = 'Opened Facebook.';
    } else if (commandIncludes(normalizedCommand, ['open instagram'])) {
        openSite('https://www.instagram.com', 'Opened Instagram'); worked = true; responseMessage = 'Opened Instagram.';
    }
    if (worked) {
        if (responseMessage) {
            updateAssistantResponse(responseMessage);
            if (commandIncludes(normalizedCommand, ['i love you', 'thank you', 'thanks', 'hello', 'goodbye', 'bye'])) {
                speakAssistantResponse(responseMessage);
            }
        }
        setLastAction(`Voice: ${normalizedCommand}`);
    } else {
        askVoiceAssistant(command);
    }
}

function updateStarRatingUI() {
    if (!starRating) return;
    const stars = starRating.querySelectorAll('span');
    stars.forEach((star) => {
        const value = Number(star.dataset.value);
        star.textContent = value <= currentRating ? '★' : '☆';
        star.classList.toggle('active', value <= currentRating);
    });
    starRating.setAttribute('aria-valuenow', String(currentRating));
    if (ratingLabel) ratingLabel.textContent = ratingMessages[currentRating];
}

function setRating(value) {
    currentRating = value;
    updateStarRatingUI();
    setLastAction(`Rating set to ${value}`);
}

function sendFeedback() {
    const message = feedbackText?.value.trim() || '';
    if (!currentRating && !message) {
        showToast('Add a rating or feedback before sending.');
        return;
    }
    const feedbackList = getStoredFeedback();
    feedbackList.unshift({
        id: Date.now(),
        user: currentUser?.username || 'guest',
        email: currentUser?.email || '',
        rating: currentRating || null,
        message: message || 'No written feedback provided.',
        submittedAt: new Date().toLocaleString()
    });
    saveFeedbackList(feedbackList);
    if (feedbackText) feedbackText.value = '';
    currentRating = 0;
    updateStarRatingUI();
    setLastAction('Feedback sent');
    showToast('Feedback saved successfully');
}

navItems.forEach((item) => item.addEventListener('click', (event) => showSection(item.dataset.section, event)));
camBtn?.addEventListener('click', toggleCamera);
voiceBtn?.addEventListener('click', () => isVoiceEnabled ? stopVoiceRecognition() : startVoiceRecognition());
mainLoginForm?.addEventListener('submit', handleMainLogin);
signupForm?.addEventListener('submit', handleSignup);
resetForm?.addEventListener('submit', handleReset);
resetIdentifier?.addEventListener('input', updateResetPrompt);
showLoginTab?.addEventListener('click', () => setAuthMode('login'));
showSignupTab?.addEventListener('click', () => setAuthMode('signup'));
showResetTab?.addEventListener('click', () => setAuthMode('reset'));
logoutBtn?.addEventListener('click', logoutMainApp);
signupNextBtn?.addEventListener('click', nextSignupStep);
signupPrevBtn?.addEventListener('click', previousSignupStep);
resetNextBtn?.addEventListener('click', nextResetStep);
resetPrevBtn?.addEventListener('click', previousResetStep);
themeToggleBtn?.addEventListener('click', toggleDarkMode);

if (starRating) {
    const stars = starRating.querySelectorAll('span');
    stars.forEach((star) => {
        star.addEventListener('click', () => setRating(Number(star.dataset.value)));
        star.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setRating(Number(star.dataset.value));
            }
        });
        star.tabIndex = 0;
        star.setAttribute('role', 'button');
    });
}

window.sendFeedback = sendFeedback;
window.navigateTo = navigateTo;

window.addEventListener('load', () => {
    if (content) content.style.transformOrigin = 'top center';
    updateStarRatingUI();
    clearTranscript();
    hideLoveResponse();
    hideAssistantResponse();
    updateThemeToggleIcon();
    setSystemStatus('System Idle', '#888');
    setLastAction('Ready');
    updateGestureLabel('No Gesture');
    setAuthMode('login');
    updateSignupStep();
    updateResetStep();
    applyMainAuthState();
    showToast(readMainSession() ? 'Touchless Tech Ready' : 'Create an account or log in');
});
