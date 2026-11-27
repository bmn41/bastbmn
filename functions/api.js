export async function onRequestPost(context) {
  const GAS_URL = 'https://script.google.com/macros/s/AKfycbywfvfpdkeskEOPgmULA0F_MFfqfSDFOqN9C3S8Z5_h63OqiBIAR7zAUKpS8hLiF00O/exec';

  try {
    const body = await context.request.text();
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body,
      redirect: 'follow'
    });

    const text = await response.text();

    if (text.trim().startsWith('<')) {
      return new Response(JSON.stringify({
        ok: false,
        error: 'GAS membalas halaman HTML, bukan JSON. Pastikan sudah Deploy New Version dan akses disetel ke Anyone.'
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
