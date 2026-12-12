// Local browser test for staff passkey sign-in, removal, and TOTP recovery.
const assert = require('node:assert/strict');
const { launch, totp } = require('./lib.cjs');

const baseUrl = 'http://localhost:8788';

async function main() {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('WebAuthn.enable');
    const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
      options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
    });

    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const biometric = page.getByRole('button', { name: 'الدخول بالبصمة', exact: true });
    const recovery = page.getByRole('button', { name: /لا أستطيع استعمال البصمة/ });
    const signOut = page.getByRole('button', { name: 'تسجيل الخروج' });
    const security = page.getByRole('link', { name: 'الأمان', exact: true });
    const remove = page.getByRole('button', { name: 'إزالة', exact: true });
    const failure = page.getByRole('alert').filter({ hasText: 'تعذّر الدخول بالبصمة' });

    await page.goto(baseUrl);
    await biometric.waitFor();
    await recovery.waitFor();
    assert.equal(await page.getByRole('tab').count(), 0, 'Daily sign-in should only show biometrics');
    await biometric.click();
    await failure.waitFor({ timeout: 75_000 });
    console.log('PASS biometric sign-in requires an enrolled credential');

    await recovery.click();
    await page.getByRole('tab', { name: 'أول دخول' }).click();
    await page.getByLabel('رقم الجوال').fill('0501234567');
    await page.getByLabel('مفتاح الإعداد').fill('local-owner-setup-key-12345');
    await page.getByRole('button', { name: 'متابعة' }).click();
    const secret = (await page.locator('.code').first().innerText()).trim();
    const setupStep = Math.floor(Date.now() / 30_000);
    await page.getByLabel('أدخل أول رمز من التطبيق لإنهاء التفعيل').fill(totp(secret));
    await page.getByRole('button', { name: 'دخول', exact: true }).click();
    await signOut.waitFor();
    await page.getByText('فعّل الدخول بالبصمة على هذا الجهاز', { exact: false }).waitFor();
    await page.screenshot({ path: 'b1.png' });

    await security.click();
    await page.getByRole('button', { name: 'تفعيل البصمة على هذا الجهاز' }).click();
    await page.getByRole('status').filter({ hasText: 'تم تفعيل الدخول بالبصمة.' }).waitFor();
    const { credentials } = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
    assert.equal(credentials.length, 1);
    await remove.waitFor();
    console.log('PASS staff passkey enrollment');
    await page.screenshot({ path: 'b2.png' });

    await signOut.click();
    await biometric.click();
    await signOut.waitFor();
    console.log('PASS biometric sign-in');

    await security.click();
    await remove.click();
    await remove.waitFor({ state: 'hidden' });
    await signOut.click();
    const denied = page.waitForResponse((response) =>
      response.url() === baseUrl + '/staff/v1/auth/passkey/verify' && response.status() === 401,
    );
    await biometric.click();
    await denied;
    await failure.waitFor();
    console.log('PASS removed passkey is rejected by the server');

    await recovery.click();
    await page.getByRole('tab', { name: 'تطبيق المصادقة' }).click();
    await page.getByLabel('رقم الجوال').fill('0501234567');
    // Wait for a fresh TOTP step only if the enrollment code could still be the current one.
    const remaining = (setupStep + 1) * 30_000 - Date.now();
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining + 100));
    await page.getByLabel('الرمز المكوّن من 6 أرقام').fill(totp(secret));
    await page.getByRole('button', { name: 'دخول', exact: true }).click();
    await signOut.waitFor();
    console.log('PASS TOTP recovery after removing the passkey');

    assert.deepEqual(errors, []);
    console.log('PASS no page errors');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error('FAIL', error);
  process.exitCode = 1;
});
