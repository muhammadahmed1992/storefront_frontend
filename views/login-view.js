import { navigate, Routes } from '../utils/routing/navigation.js';
import AuthService from '../services/auth.service.js';
import { getAuthUser, canAccessAdmin } from '../utils/auth.js';

export function mountLogin(outlet) {
  const existing = getAuthUser();
  if (existing) {
    navigate(canAccessAdmin(existing) ? 'admin' : 'home');
    return;
  }

  outlet.innerHTML = `
<section class="py-16 bg-secondary" style="min-height:80vh;display:flex;align-items:center;">
  <div class="container">
    <div class="card shadow-lg mx-auto" style="max-width:440px;padding:2.5rem 2rem;">

      <div class="text-center mb-6">
        <a href="${Routes.home()}" data-spa class="d-inline-flex align-items-center gap-2 text-decoration-none mb-4">
          <div style="width:44px;height:44px;background:var(--primary-500);border-radius:10px;display:flex;align-items:center;justify-content:center;">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="white"/>
            </svg>
          </div>
          <span style="font-size:22px;font-weight:700;" class="text-neutral-1000">Store<span class="text-primary">Front</span></span>
        </a>
        <h4 class="mb-1" style="font-size:1.35rem;font-weight:700;">Welcome back</h4>
        <p class="text-secondary" style="font-size:14px;">Sign in to continue shopping or manage your store</p>
      </div>

      <div id="loginError" class="d-none mb-4" style="background:#fff2f2;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:10px 14px;font-size:14px;"></div>

      <form id="loginForm" novalidate>
        <div class="mb-4">
          <label class="form-label fw-medium" style="font-size:14px;">Email address</label>
          <input type="email" id="loginEmail" class="form-control" placeholder="you@example.com"
            autocomplete="email" style="height:44px;" />
        </div>
        <div class="mb-2">
          <label class="form-label fw-medium" style="font-size:14px;">Password</label>
          <div class="relative">
            <input type="password" id="loginPassword" class="form-control" placeholder="Your password"
              autocomplete="current-password" style="height:44px;padding-right:42px;" />
            <button type="button" id="togglePwd" class="btn" title="Show/hide"
              style="position:absolute;right:0;top:0;bottom:0;width:42px;background:none;border:none;color:var(--neutral-400);padding:0;display:flex;align-items:center;justify-content:center;">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M2 12C2 12 5 5 12 5s10 7 10 7-3 7-10 7S2 12 2 12Z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="mb-5 text-right">
          <a href="#" class="text-secondary" style="font-size:13px;">Forgot password?</a>
        </div>
        <button type="submit" id="loginBtn" class="btn btn-primary w-100%" style="height:46px;font-size:15px;font-weight:600;">
          Sign in
        </button>
      </form>

      <div class="py-4">
        <div class="d-flex relative border-top align-items-center justify-content-center">
          <small class="text-uppercase bg-base text-muted px-2" style="margin-top:-12px;background:#fff!important;">or</small>
        </div>
      </div>

      <p class="text-center" style="font-size:14px;color:#6c757d;">
        New to StoreFront?&nbsp;
        <a href="${Routes.signup()}" data-spa class="fw-medium text-primary">Create a free account</a>
      </p>
    </div>
  </div>
</section>`;

  const form = outlet.querySelector('#loginForm');
  const errBox = outlet.querySelector('#loginError');
  const pwdIn = outlet.querySelector('#loginPassword');
  const loginBtn = outlet.querySelector('#loginBtn');
  const toggleB = outlet.querySelector('#togglePwd');

  toggleB.addEventListener('click', () => {
    const show = pwdIn.type === 'password';
    pwdIn.type = show ? 'text' : 'password';
    toggleB.querySelector('svg').style.color = show ? 'var(--primary-500)' : '';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('d-none');

    const email = outlet.querySelector('#loginEmail').value.trim();
    const pwd = pwdIn.value;

    if (!email || !pwd) {
      showErr('Please fill in all fields.');
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in…';

    try {
      const { user } = await AuthService.login(email, pwd);
      let target = canAccessAdmin(user) ? 'admin' : 'home';
      try {
        const redirect = sessionStorage.getItem('auth:redirect');
        if (redirect) {
          sessionStorage.removeItem('auth:redirect');
          if (redirect.startsWith('/admin') && canAccessAdmin(user)) {
            history.replaceState({}, '', redirect);
            target = 'admin';
          } else if (!redirect.startsWith('/admin')) {
            history.replaceState({}, '', redirect);
            target = 'home';
          }
        }
      } catch {
        /* ignore */
      }
      navigate(target);
    } catch (err) {
      showErr(err?.message || 'Incorrect email or password.');
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign in';
    }
  });

  function showErr(msg) {
    errBox.textContent = msg;
    errBox.classList.remove('d-none');
  }
}
