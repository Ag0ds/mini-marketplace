<script lang="ts">
  import { api } from '$lib/api'
  import { onMount } from 'svelte'
  let me: any
  let bookings: any[] = []
  let types: any[] = []
  let form = { typeId: 1, name: '', description: '', photos: '' }

  async function load() {
    [me, bookings, types] = await Promise.all([
      api('/me/provider'),
      api('/me/provider/bookings'),
      api('/service-types')
    ])
  }
  async function createService(){
    const photos = form.photos.split(',').map(s=>s.trim()).filter(Boolean)
    await api('/me/provider/services', { method:'POST', body: JSON.stringify({ ...form, photos }) })
    form = { typeId: 1, name: '', description: '', photos: '' }
    await load()
  }
  onMount(load)
</script>

<div class="max-w-6xl mx-auto p-4 space-y-6">
  <h1 class="text-2xl font-bold">Painel do Prestador</h1>

  {#if me}
  <section class="card">
    <h2 class="font-semibold mb-2">Meu perfil</h2>
    <div class="text-sm text-gray-600">Cidade: {me.city ?? '—'} • Bairro: {me.district ?? '—'}</div>
  </section>

  <section class="card">
    <h2 class="font-semibold mb-3">Criar novo serviço</h2>
    <div class="grid md:grid-cols-4 gap-2">
      <select class="input" bind:value={form.typeId}>
        {#each types as t}<option value={t.id}>{t.name}</option>{/each}
      </select>
      <input class="input" placeholder="Nome" bind:value={form.name} />
      <input class="input" placeholder="Descrição" bind:value={form.description} />
      <input class="input" placeholder="Fotos (URLs, separadas por vírgula)" bind:value={form.photos} />
    </div>
    <div class="mt-3"><button class="btn btn-primary" on:click={createService}>Criar</button></div>
  </section>

  <section class="card">
    <h2 class="font-semibold mb-3">Meus serviços</h2>
    <div class="grid md:grid-cols-2 gap-3">
      {#each me.services as s}
        <div class="border rounded-xl p-3">
          <div class="font-semibold">{s.name} <span class="badge ml-2">{s.type?.name}</span></div>
          <div class="text-sm text-gray-600">{s.description}</div>
          <div class="mt-2 text-sm">
            <div class="font-medium">Variações</div>
            <ul class="list-disc ml-5">
              {#each s.variations as v}
                <li>{v.name} — R$ {(v.priceCents/100).toFixed(2)} — {v.durationMin} min</li>
              {/each}
            </ul>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <section class="card">
    <h2 class="font-semibold mb-3">Contratações</h2>
    <div class="space-y-2">
      {#each bookings as b}
        <div class="flex items-center justify-between border rounded-xl p-3">
          <div>
            <div class="font-semibold">{b.service?.name} — {b.variation?.name}</div>
            <div class="text-sm text-gray-600">{new Date(b.startAt).toLocaleString()} → {new Date(b.endAt).toLocaleString()}</div>
            <div class="text-xs text-gray-500">Cliente: {b.client?.name} ({b.client?.email})</div>
          </div>
          {#if b.status === 'CONFIRMED'}
            <button class="btn" on:click={async()=>{ await api(`/bookings/${b.id}/cancel`, { method:'POST' }); bookings = await api('/me/provider/bookings') }}>Cancelar</button>
          {/if}
        </div>
      {/each}
    </div>
  </section>
  {/if}
</div>
