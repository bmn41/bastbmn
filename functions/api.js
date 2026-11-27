const GAS_URL = 'https://script.google.com/macros/s/AKfycbywfvfpdkeskEOPgmULA0F_MFfqfSDFOqN9C3S8Z5_h63OqiBIAR7zAUKpS8hLiF00O/exec';

function extractHtmlError(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

// Buka https://bastbmn.pages.dev/api di browser untuk cek status koneksi
export async function onRequestGet() {
  try {
    const res = await fetch(GAS_URL + '?ping=1', { redirect: 'follow' });
    const text = await res.text();
    const isGoogleLogin = res.url.includes('accounts.google.com');

    return new Response(JSON.stringify({
      cloudflare_proxy: 'AKTIF',
      gas_status: res.status,
      butuh_login_google: isGoogleLogin,
      balasan_gas: text.trim().startsWith('<') ? extractHtmlError(text) : text
    }, null, 2), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
}

// Jalur utama untuk login & semua fitur aplikasi
export async function onRequestPost(context) {
  try {
    const body = await context.request.text();

    // Kirim POST ke GAS dengan redirect manual
    let response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body,
      redirect: 'manual'
    });

    // Tangani redirect 302 khas Google Apps Script ke script.googleusercontent.com
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('GAS melakukan redirect tanpa header Location.');
      }
      if (location.includes('accounts.google.com')) {
        return new Response(JSON.stringify({
          ok: false,
          error: 'Akses GAS meminta login Google. Ubah "Who has access" di Apps Script menjadi Anyone.'
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      response = await fetch(location, { method: 'GET', redirect: 'follow' });
    }

    const text = await response.text();

    if (response.url && response.url.includes('accounts.google.com')) {
      return new Response(JSON.stringify({
        ok: false,
        error: 'Akses GAS meminta login Google. Ubah "Who has access" di Apps Script menjadi Anyone.'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }

    if (text.trim().startsWith('<')) {
      return new Response(JSON.stringify({
        ok: false,
        error: 'Balasan HTML dari GAS (Status ' + response.status + '): ' + extractHtmlError(text)
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }

    return new Response(text, {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  } catch (err) {
    return new Response(JSON.stringify({
      ok: false,
      error: 'Gagal menghubungi GAS: ' + err.message
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
}
