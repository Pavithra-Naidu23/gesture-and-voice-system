const FEEDBACK_STORAGE_KEY = 'touchless-tech-feedback-list';
const ADMIN_SESSION_KEY = 'touchless-tech-admin-session';
const ADMIN_USER = { username: 'admin', password: 'admin123' };

const adminLoginGate = document.getElementById('adminLoginGate');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminUsername = document.getElementById('adminUsername');
const adminPassword = document.getElementById('adminPassword');
const adminLoginHint = document.getElementById('adminLoginHint');
const adminLayout = document.getElementById('adminLayout');
const feedbackCount = document.getElementById('feedbackCount');
const averageRating = document.getElementById('averageRating');
const latestUser = document.getElementById('latestUser');
const feedbackTable = document.getElementById('feedbackTable');
const feedbackTableBody = document.getElementById('feedbackTableBody');
const feedbackEmpty = document.getElementById('feedbackEmpty');
const clearFeedbackBtn = document.getElementById('clearFeedbackBtn');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');

function readAdminSession() {
    try {
        const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        return null;
    }
}

function saveAdminSession(user) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(user));
}

function clearAdminSession() {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

function getFeedbackList() {
    try {
        const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.warn('Unable to read feedback list:', error);
        return [];
    }
}

function applyAdminAuthState() {
    const isLoggedIn = Boolean(readAdminSession()?.username);
    document.body.classList.toggle('app-locked', !isLoggedIn);
    adminLoginGate?.classList.toggle('hidden', isLoggedIn);
    adminLayout?.classList.toggle('hidden', !isLoggedIn);

    if (!isLoggedIn) {
        adminUsername?.focus();
    }
}

function renderFeedbackTable() {
    if (!readAdminSession()?.username) {
        return;
    }

    const feedbackList = getFeedbackList();
    const ratedItems = feedbackList.filter((item) => typeof item.rating === 'number' && item.rating > 0);
    const average = ratedItems.length
        ? (ratedItems.reduce((sum, item) => sum + item.rating, 0) / ratedItems.length).toFixed(1)
        : '0.0';

    if (feedbackCount) {
        feedbackCount.textContent = String(feedbackList.length);
    }

    if (averageRating) {
        averageRating.textContent = average;
    }

    if (latestUser) {
        latestUser.textContent = feedbackList[0]?.user || 'None';
    }

    if (!feedbackTableBody || !feedbackTable || !feedbackEmpty) {
        return;
    }

    feedbackTableBody.innerHTML = '';

    if (!feedbackList.length) {
        feedbackTable.hidden = true;
        feedbackEmpty.hidden = false;
        return;
    }

    feedbackEmpty.hidden = true;
    feedbackTable.hidden = false;

    feedbackList.forEach((item) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.user || 'guest'}</td>
            <td>${item.rating ?? '-'}</td>
            <td>${item.message || 'No message'}</td>
            <td>${item.submittedAt || '-'}</td>
        `;
        feedbackTableBody.appendChild(row);
    });
}

function handleAdminLogin(event) {
    event.preventDefault();

    const username = adminUsername?.value.trim() || '';
    const password = adminPassword?.value || '';

    if (username === ADMIN_USER.username && password === ADMIN_USER.password) {
        saveAdminSession({ username });
        adminLoginForm?.reset();
        if (adminLoginHint) {
            adminLoginHint.textContent = `Welcome, ${username}.`;
        }
        applyAdminAuthState();
        renderFeedbackTable();
        return;
    }

    if (adminLoginHint) {
        adminLoginHint.textContent = 'Invalid credentials. Please contact the administrator.';
    }
}

function clearFeedback() {
    localStorage.removeItem(FEEDBACK_STORAGE_KEY);
    renderFeedbackTable();
}

function logoutAdmin() {
    clearAdminSession();
    if (adminLoginHint) {
        adminLoginHint.textContent = 'Only authorized admins can access this dashboard.';
    }
    applyAdminAuthState();
}

adminLoginForm?.addEventListener('submit', handleAdminLogin);
clearFeedbackBtn?.addEventListener('click', clearFeedback);
adminLogoutBtn?.addEventListener('click', logoutAdmin);

window.addEventListener('load', () => {
    applyAdminAuthState();
    renderFeedbackTable();
});
