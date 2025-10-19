<script lang="ts">
  import { api } from '$lib/api'
  import { onMount } from 'svelte'
  export let params: { id: string }
  let svc: any
  let varId = ''
  let date = new Date().toISOString().slice(0,10)
  let slots: string[] = []
  let error = ''

  async function load(){
    svc = await api('/services/'+params.id)
    if (svc.variations?.length) varId = svc.variations[0].id
    await loadSlots()
  }
  async function loadSlots(){
    if(!varId) { slots = []; return }
    try{
      slots = await api(`/services/${params.id}/variations/${varId}/slots?date=${date}`)
    }catch(e:any){ error = e.message }
  }
  function goCheckout(s: string){ window.location.href = `/checkout/${varId}?startAt=${encodeURIComponent(s)}` }
  onMount(load)
</script>

<div class="max-w-4xl mx-auto p-4 space-y-4">
  {#if svc}
    <div class="card">
      <div class="grid md:grid-cols-2 gap-4">
        {#if svc.photos?.[0]}<img src={svc.photos[0].url} class="rounded-xl w-full" />{/if}
        <div>
          <h1 class="text-2xl font-bold mb-2">{svc.name}</h1>
          <p class="text-gray-700 mb-2">{svc.description}</p>
          <p class="text-sm text-gray-500">Prestador: {svc.provider?.user?.name ?? '—'} — {svc.provider?.city}</p>

          <div class="mt-4 space-y-2">
            <label>Variação</label>
            <select class="input" bind:value={varId} on:change={loadSlots}>
              {#each svc.variations as v}
                <option value={v.id}>{v.name} — R$ {(v.priceCents/100).toFixed(2)} — {v.durationMin} min</option>
              {/each}
            </select>

            <label>Data</label>
            <input type="date" class="input" bind:value={date} on:change={loadSlots} />

            <div class="mt-2 grid grid-cols-3 gap-2">
              {#if slots.length === 0}
                <span class="text-gray-500">Sem horários disponíveis.</span>
              {/if}
              {#each slots as s}
                <button class="btn" on:click={() => goCheckout(s)}>{new Date(s).toLocaleTimeString()}</button>
              {/each}
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>
