const GAS_URL = 'https://script.google.com/macros/s/AKfycbywfvfpdkeskEOPgmULA0F_MFfqfSDFOqN9C3S8Z5_h63OqiBIAR7zAUKpS8hLiF00O/exec';

// Tes koneksi cepat dengan membuka https://domain-anda.pages.dev/api di browser
export async function onRequestGet() {
  try {
    const res = await fetch(GAS_URL + '?ping=1', { redirect: 'follow' });
    const text = await res.text();
    const isGoogleLogin = res.url.includes('accounts.google.com');

    return new Response(JSON.stringify({
      cloudflare_proxy: 'AKTIF',
      gas_status: res.status,
      butuh_login_google: isGoogleLogin,
      balasan_gas: text.slice(0, 300)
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
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body,
      redirect: 'follow'
    });

    const text = await response.text();

    if (response.url.includes('accounts.google.com')) {
      return new Response(JSON.stringify({
        ok: false,
        error: 'Akses GAS masih meminta login Google. Di Apps Script, ubah "Who has access" menjadi Anyone (Siapa saja).'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }

    if (text.trim().startsWith('<')) {
      return new Response(JSON.stringify({
        ok: false,
        error: 'GAS membalas HTML, bukan JSON. Pastikan di Apps Script sudah Deploy > Manage deployments > Edit > Version: New version.'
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
