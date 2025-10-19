<script lang="ts">
  import { api } from '$lib/api'
  import { onMount } from 'svelte'
  let q = ''
  let city = ''
  let typeId: number | '' = ''
  let services: any[] = []
  let types: any[] = []

  async function loadTypes(){ types = await api('/service-types') }
  async function search(){
    const params = new URLSearchParams()
    if(q) params.set('q', q)
    if(city) params.set('city', city)
    if(typeId!=='') params.set('typeId', String(typeId))
    services = await api('/services?'+params.toString())
  }
  onMount(async()=>{ await loadTypes(); await search() })
</script>

<div class="max-w-5xl mx-auto p-4 space-y-4">
  <div class="card">
    <div class="grid md:grid-cols-4 gap-3">
      <input class="input" placeholder="Buscar por nome/descrição" bind:value={q} />
      <input class="input" placeholder="Cidade" bind:value={city} />
      <select class="input" bind:value={typeId}>
        <option value="">Tipo</option>
        {#each types as t}<option value={t.id}>{t.name}</option>{/each}
      </select>
      <button class="btn btn-primary" on:click={search}>Buscar</button>
    </div>
  </div>

  <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
    {#each services as s}
      <a href={'/servicos/'+s.id} class="card hover:shadow">
        {#if s.photos?.[0]}<img src={s.photos[0].url} alt="foto" class="rounded-xl mb-2" />{/if}
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">{s.name}</h3>
          <span class="badge">{s.type?.name}</span>
        </div>
        <p class="text-sm text-gray-600 line-clamp-2">{s.description}</p>
      </a>
    {/each}
  </div>
</div>
