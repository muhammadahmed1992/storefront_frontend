import { navigate, Routes } from '../utils/routing/navigation.js';
import { renderCurrent } from '../components/spa-router.js';
import AuthService from '../services/auth.service.js';
import {
  getAuthUser,
  followAuthRedirectAfterLogin,
  redirectToVerifyEmail,
} from '../utils/auth.js';

export function mountSignup(outlet) {
  const existing = getAuthUser();
  if (existing) {
    if (followAuthRedirectAfterLogin(existing)) {
      renderCurrent();
      return;
    }
    navigate('home');
    return;
  }

  outlet.innerHTML = `
<section class="py-16 bg-secondary" style="min-height:80vh;display:flex;align-items:center;">
  <div class="container">
    <div class="card shadow-lg mx-auto" style="max-width:460px;padding:2.5rem 2rem;">

      <div class="text-center mb-6">
        <a href="${Routes.home()}" data-spa class="d-inline-flex align-items-center gap-2 text-decoration-none mb-4">
          <div style="width:44px;height:44px;background:var(--primary-500);border-radius:10px;display:flex;align-items:center;justify-content:center;">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="white"/>
            </svg>
          </div>
          <span style="font-size:22px;font-weight:700;" class="text-neutral-1000">Store<span class="text-primary">Front</span></span>
        </a>
        <h4 class="mb-1" style="font-size:1.35rem;font-weight:700;">Create your account</h4>
        <p class="text-secondary" style="font-size:14px;">Customer accounts — shop and track orders</p>
      </div>

      <div id="signupError" class="d-none mb-4" style="background:#fff2f2;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:10px 14px;font-size:14px;"></div>

      <form id="signupForm" novalidate>
        <div class="mb-4">
          <label class="form-label fw-medium" style="font-size:14px;">Full name</label>
          <input type="text" id="signupName" class="form-control" placeholder="Ahmed Khan"
            autocomplete="name" style="height:44px;" />
        </div>
        <div class="mb-4">
          <label class="form-label fw-medium" style="font-size:14px;">Email address</label>
          <input type="email" id="signupEmail" class="form-control" placeholder="you@example.com"
            autocomplete="email" style="height:44px;" />
        </div>
        <div class="mb-4">
          <label class="form-label fw-medium" style="font-size:14px;">Password</label>
          <div class="relative">
            <input type="password" id="signupPassword" class="form-control" placeholder="Min. 6 characters"
              autocomplete="new-password" style="height:44px;padding-right:42px;" />
            <button type="button" id="togglePwd" class="btn" title="Show/hide"
              style="position:absolute;right:0;top:0;bottom:0;width:42px;background:none;border:none;color:var(--neutral-400);padding:0;display:flex;align-items:center;justify-content:center;">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M2 12C2 12 5 5 12 5s10 7 10 7-3 7-10 7S2 12 2 12Z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="mb-5">
          <label class="form-label fw-medium" style="font-size:14px;">Confirm password</label>
          <input type="password" id="signupConfirm" class="form-control" placeholder="Re-enter password"
            autocomplete="new-password" style="height:44px;" />
        </div>

        <div class="mb-5" id="strengthWrap" style="display:none;">
          <div style="height:4px;border-radius:999px;background:var(--neutral-100,#f3f4f6);overflow:hidden;">
            <div id="strengthBar" style="height:100%;width:0%;border-radius:999px;transition:width .3s,background .3s;"></div>
          </div>
          <div id="strengthLabel" style="font-size:11px;margin-top:4px;color:var(--neutral-400);"></div>
        </div>

        <button type="submit" id="signupBtn" class="btn btn-primary w-100%" style="height:46px;font-size:15px;font-weight:600;">
          Create account
        </button>
      </form>

      <div class="py-4">
        <div class="d-flex relative border-top align-items-center justify-content-center">
          <small class="text-uppercase text-muted px-2" style="margin-top:-12px;background:#fff!important;">or</small>
        </div>
      </div>

      <p class="text-center" style="font-size:14px;color:#6c757d;">
        Already have an account?&nbsp;
        <a href="${Routes.login()}" data-spa class="fw-medium text-primary">Sign in</a>
      </p>
    </div>
  </div>
</section>`;

  const form = outlet.querySelector('#signupForm');
  const errBox = outlet.querySelector('#signupError');
  const pwdIn = outlet.querySelector('#signupPassword');
  const signupBtn = outlet.querySelector('#signupBtn');
  const toggleB = outlet.querySelector('#togglePwd');
  const strBar = outlet.querySelector('#strengthBar');
  const strLabel = outlet.querySelector('#strengthLabel');
  const strWrap = outlet.querySelector('#strengthWrap');

  toggleB.addEventListener('click', () => {
    const show = pwdIn.type === 'password';
    pwdIn.type = show ? 'text' : 'password';
    toggleB.querySelector('svg').style.color = show ? 'var(--primary-500)' : '';
  });

  pwdIn.addEventListener('input', () => {
    const v = pwdIn.value;
    if (!v) {
      strWrap.style.display = 'none';
      return;
    }
    strWrap.style.display = 'block';
    const score = calcStrength(v);
    const levels = [
      { w: '25%', c: '#ef4444', l: 'Weak' },
      { w: '50%', c: '#f97316', l: 'Fair' },
      { w: '75%', c: '#eab308', l: 'Good' },
      { w: '100%', c: '#22c55e', l: 'Strong' },
    ];
    const lvl = levels[Math.min(score, 3)];
    strBar.style.width = lvl.w;
    strBar.style.background = lvl.c;
    strLabel.textContent = lvl.l;
    strLabel.style.color = lvl.c;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('d-none');

    const fullName = outlet.querySelector('#signupName').value.trim();
    const email = outlet.querySelector('#signupEmail').value.trim();
    const pwd = pwdIn.value;
    const confirm = outlet.querySelector('#signupConfirm').value;

    if (!fullName) {
      showErr('Please enter your full name.');
      return;
    }
    if (!email || !email.includes('@')) {
      showErr('Please enter a valid email address.');
      return;
    }
    if (pwd.length < 6) {
      showErr('Password must be at least 6 characters.');
      return;
    }
    if (pwd !== confirm) {
      showErr('Passwords do not match.');
      return;
    }

    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts[0] || fullName;
    const lastName = nameParts.slice(1).join(' ') || undefined;

    signupBtn.disabled = true;
    signupBtn.textContent = 'Creating account…';

    try {
      const result = await AuthService.register({ email, password: pwd, firstName, lastName });
      const verifyEmail = result?.email || email;
      const needsVerification = result?.requiresEmailVerification !== false;

      if (needsVerification) {
        redirectToVerifyEmail(verifyEmail, { password: pwd });
        return;
      }

      const { user } = await AuthService.login(email, pwd);
      if (followAuthRedirectAfterLogin(user)) {
        renderCurrent();
        return;
      }
      navigate('home');
    } catch (err) {
      showErr(err?.message || 'Registration failed.');
    } finally {
      signupBtn.disabled = false;
      signupBtn.textContent = 'Create account';
    }
  });

  function showErr(msg) {
    errBox.textContent = msg;
    errBox.classList.remove('d-none');
  }

  function calcStrength(pwd) {
    let s = 0;
    if (pwd.length >= 8) s++;
    if (/[A-Z]/.test(pwd)) s++;
    if (/[0-9]/.test(pwd)) s++;
    if (/[^A-Za-z0-9]/.test(pwd)) s++;
    return s;
  }
}
