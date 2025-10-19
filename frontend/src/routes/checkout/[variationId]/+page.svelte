<script lang="ts">
  import { api } from '$lib/api'
  import { isAuth } from '$lib/stores/auth'
  export let params: { variationId: string }
  export let url: URL
  let startAt = decodeURIComponent(url.searchParams.get('startAt') || '')
  let status = ''
  let error = ''
  async function confirm() {
    try {
      status = 'enviando'
      await api('/bookings', { method: 'POST', body: JSON.stringify({ variationId: params.variationId, startAt }) })
      status = 'ok'
      setTimeout(()=>{ window.location.href = '/app/minhas-reservas' }, 800)
    } catch (e:any) { status = ''; error = e.message }
  }
</script>

<div class="max-w-md mx-auto p-6 card space-y-3">
  <h1 class="text-xl font-bold">Confirmar contratação</h1>
  <p>Início: <strong>{new Date(startAt).toLocaleString()}</strong></p>
  {#if !$isAuth}<p class="text-red-600">Você precisa estar logado.</p>{/if}
  {#if error}<p class="text-red-600">{error}</p>{/if}
  <button class="btn btn-primary w-full" on:click={confirm} disabled={!$isAuth || status==='enviando'}>
    {status==='enviando' ? 'Enviando...' : 'Confirmar'}
  </button>
</div>
