import { navigate, Routes } from '../utils/routing/navigation.js';
import { renderCurrent } from '../components/spa-router.js';
import AuthService from '../services/auth.service.js';
import {
  getAuthUser,
  followAuthRedirectAfterLogin,
  getPendingVerification,
  clearPendingVerification,
} from '../utils/auth.js';

export function mountVerifyEmail(outlet, routeParams) {
  const existing = getAuthUser();
  if (existing) {
    navigate('home');
    return;
  }

  const params = routeParams instanceof URLSearchParams
    ? routeParams
    : new URLSearchParams(window.location.search);
  const pending = getPendingVerification();
  const email = (params.get('email') || pending?.email || '').trim();

  if (!email) {
    navigate('signup');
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
        <h4 class="mb-1" style="font-size:1.35rem;font-weight:700;">Verify your email</h4>
        <p class="text-secondary" style="font-size:14px;">We sent a 6-digit code to<br><strong id="verifyEmailLabel">${email}</strong></p>
      </div>

      <div id="verifyError" class="d-none mb-4" style="background:#fff2f2;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:10px 14px;font-size:14px;"></div>
      <div id="verifySuccess" class="d-none mb-4" style="background:#ecfdf5;border:1px solid #6ee7b7;color:#047857;border-radius:8px;padding:10px 14px;font-size:14px;"></div>

      <form id="verifyForm" novalidate>
        <div class="mb-4">
          <label class="form-label fw-medium" style="font-size:14px;">Verification code</label>
          <input type="text" id="verifyOtp" class="form-control text-center" placeholder="123456"
            inputmode="numeric" autocomplete="one-time-code" maxlength="6"
            style="height:48px;font-size:20px;letter-spacing:6px;" />
        </div>

        <button type="submit" id="verifyBtn" class="btn btn-primary w-100%" style="height:46px;font-size:15px;font-weight:600;">
          Verify email
        </button>
      </form>

      <p class="text-center mt-4 mb-0" style="font-size:14px;color:#6c757d;">
        Didn't receive the code?
        <button type="button" id="resendBtn" class="btn btn-link p-0 align-baseline fw-medium" style="font-size:14px;">Resend code</button>
      </p>

      <p class="text-center mt-3 mb-0" style="font-size:14px;color:#6c757d;">
        Wrong email?&nbsp;
        <a href="${Routes.signup()}" data-spa class="fw-medium text-primary">Sign up again</a>
      </p>
    </div>
  </div>
</section>`;

  const form = outlet.querySelector('#verifyForm');
  const errBox = outlet.querySelector('#verifyError');
  const okBox = outlet.querySelector('#verifySuccess');
  const otpInput = outlet.querySelector('#verifyOtp');
  const verifyBtn = outlet.querySelector('#verifyBtn');
  const resendBtn = outlet.querySelector('#resendBtn');

  otpInput.addEventListener('input', () => {
    otpInput.value = otpInput.value.replace(/\D/g, '').slice(0, 6);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('d-none');
    okBox.classList.add('d-none');

    const otp = otpInput.value.trim();
    if (otp.length !== 6) {
      showErr('Please enter the 6-digit verification code.');
      return;
    }

    verifyBtn.disabled = true;
    verifyBtn.textContent = 'Verifying…';

    try {
      await AuthService.verifyEmail(email, otp);
      showOk('Email verified! Signing you in…');

      const creds = getPendingVerification();
      if (creds?.password) {
        const { user } = await AuthService.login(email, creds.password);
        clearPendingVerification();
        if (followAuthRedirectAfterLogin(user)) {
          renderCurrent();
          return;
        }
        navigate('home');
        return;
      }

      clearPendingVerification();
      navigate('login');
    } catch (err) {
      showErr(err?.message || 'Verification failed. Please try again.');
    } finally {
      verifyBtn.disabled = false;
      verifyBtn.textContent = 'Verify email';
    }
  });

  resendBtn.addEventListener('click', async () => {
    errBox.classList.add('d-none');
    okBox.classList.add('d-none');
    resendBtn.disabled = true;
    resendBtn.textContent = 'Sending…';

    try {
      await AuthService.resendVerification(email);
      showOk('A new verification code has been sent.');
    } catch (err) {
      showErr(err?.message || 'Could not resend code. Please try again later.');
    } finally {
      resendBtn.disabled = false;
      resendBtn.textContent = 'Resend code';
    }
  });

  function showErr(msg) {
    errBox.textContent = msg;
    errBox.classList.remove('d-none');
  }

  function showOk(msg) {
    okBox.textContent = msg;
    okBox.classList.remove('d-none');
  }
}
